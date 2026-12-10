use anyhow::{Context, Result, bail};
use serde::{Deserialize, Serialize};
use std::{future::Future, path::Path, process::Command, time::Duration};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct WatchdogConfig {
    pub lkg_sha: String,
    pub candidate_sha: String,
    pub health_timeout_ms: u64,
    pub poll_interval_ms: u64,
}

impl WatchdogConfig {
    pub fn new(lkg_sha: impl Into<String>, candidate_sha: impl Into<String>) -> Self {
        Self {
            lkg_sha: lkg_sha.into(),
            candidate_sha: candidate_sha.into(),
            health_timeout_ms: 15_000,
            poll_interval_ms: 250,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "status", rename_all = "snake_case")]
pub enum WatchdogOutcome {
    Healthy {
        candidate_sha: String,
        attempts: u32,
    },
    RolledBack {
        from_sha: String,
        to_sha: String,
        reason: String,
        attempts: u32,
    },
}

/// Poll a canary health probe until it returns `Ok(true)` or the timeout expires.
/// On timeout or fatal probe error, invokes `rollback` with `config.lkg_sha`.
pub async fn verify_canary_or_rollback<P, PFut, R, RFut>(
    config: &WatchdogConfig,
    mut probe: P,
    rollback: R,
) -> Result<WatchdogOutcome>
where
    P: FnMut() -> PFut,
    PFut: Future<Output = Result<bool>>,
    R: FnOnce(String) -> RFut,
    RFut: Future<Output = Result<()>>,
{
    let timeout = Duration::from_millis(config.health_timeout_ms.max(1));
    let interval = Duration::from_millis(config.poll_interval_ms.max(1));
    let deadline = tokio::time::Instant::now() + timeout;
    let mut attempts: u32 = 0;
    let mut last_error;

    loop {
        attempts = attempts.saturating_add(1);
        match probe().await {
            Ok(true) => {
                return Ok(WatchdogOutcome::Healthy {
                    candidate_sha: config.candidate_sha.clone(),
                    attempts,
                });
            }
            Ok(false) => {
                last_error = "canary health probe returned unhealthy".into();
            }
            Err(error) => {
                last_error = format!("canary health probe error: {error:#}");
            }
        }

        let now = tokio::time::Instant::now();
        if now >= deadline {
            break;
        }
        let sleep_for = interval.min(deadline.saturating_duration_since(now));
        tokio::time::sleep(sleep_for).await;
    }

    rollback(config.lkg_sha.clone())
        .await
        .with_context(|| format!("watchdog rollback to {} failed", config.lkg_sha))?;

    Ok(WatchdogOutcome::RolledBack {
        from_sha: config.candidate_sha.clone(),
        to_sha: config.lkg_sha.clone(),
        reason: last_error,
        attempts,
    })
}

/// Reset a local bare-metal deployment checkout back to the Last-Known-Good SHA.
pub fn git_reset_to_lkg(repo_dir: &Path, lkg_sha: &str) -> Result<()> {
    let trimmed = lkg_sha.trim();
    if trimmed.is_empty()
        || !trimmed
            .chars()
            .all(|ch| ch.is_ascii_hexdigit() && ch.is_ascii_lowercase() || ch.is_ascii_digit())
        || trimmed.len() < 7
    {
        bail!("invalid LKG commit SHA: {lkg_sha}");
    }
    let output = Command::new("git")
        .arg("-C")
        .arg(repo_dir)
        .args(["reset", "--hard", trimmed])
        .output()
        .context("failed to execute git reset for watchdog rollback")?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        bail!("git reset --hard {trimmed} failed: {}", stderr.trim());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::{
        Arc,
        atomic::{AtomicU32, Ordering},
    };

    #[tokio::test]
    async fn succeeds_when_canary_becomes_healthy_within_window() {
        let config = WatchdogConfig {
            lkg_sha: "aaaa1111".into(),
            candidate_sha: "bbbb2222".into(),
            health_timeout_ms: 500,
            poll_interval_ms: 10,
        };
        let calls = Arc::new(AtomicU32::new(0));
        let probe_calls = calls.clone();
        let rolled_back = Arc::new(AtomicU32::new(0));
        let rollback_counter = rolled_back.clone();

        let outcome = verify_canary_or_rollback(
            &config,
            move || {
                let probe_calls = probe_calls.clone();
                async move { Ok(probe_calls.fetch_add(1, Ordering::SeqCst) >= 2) }
            },
            move |_| {
                let rollback_counter = rollback_counter.clone();
                async move {
                    rollback_counter.fetch_add(1, Ordering::SeqCst);
                    Ok(())
                }
            },
        )
        .await
        .expect("watchdog result");

        assert_eq!(
            outcome,
            WatchdogOutcome::Healthy {
                candidate_sha: "bbbb2222".into(),
                attempts: 3,
            }
        );
        assert_eq!(rolled_back.load(Ordering::SeqCst), 0);
    }

    #[tokio::test]
    async fn rolls_back_to_lkg_when_canary_stays_unhealthy() {
        let config = WatchdogConfig {
            lkg_sha: "aaaa1111".into(),
            candidate_sha: "bbbb2222".into(),
            health_timeout_ms: 35,
            poll_interval_ms: 10,
        };
        let rolled_to = Arc::new(tokio::sync::Mutex::new(None::<String>));
        let rolled_to_clone = rolled_to.clone();

        let outcome = verify_canary_or_rollback(
            &config,
            || async { Ok(false) },
            move |sha| {
                let rolled_to_clone = rolled_to_clone.clone();
                async move {
                    *rolled_to_clone.lock().await = Some(sha);
                    Ok(())
                }
            },
        )
        .await
        .expect("watchdog rollback result");

        match outcome {
            WatchdogOutcome::RolledBack {
                from_sha,
                to_sha,
                attempts,
                ..
            } => {
                assert_eq!(from_sha, "bbbb2222");
                assert_eq!(to_sha, "aaaa1111");
                assert!(attempts >= 2);
            }
            other => panic!("expected rollback, got {other:?}"),
        }
        assert_eq!(rolled_to.lock().await.as_deref(), Some("aaaa1111"));
    }
}
