use crate::output::Output;
use anyhow::{Context, Result};
use clap::Subcommand;
use kipivo_runner::evolution::{
    classify_paths,
    race::{VariantReport, rank_variants},
    watchdog::{WatchdogConfig, WatchdogOutcome, git_reset_to_lkg, verify_canary_or_rollback},
};
use std::{fs, path::PathBuf, process::Command, time::Duration};

#[derive(Subcommand)]
pub enum EvolveAction {
    /// Classify changed files against SOUL.md autonomy tiers (L1 / L2 / L3).
    Classify {
        /// Paths to classify; defaults to `git diff --name-only HEAD` when omitted.
        files: Vec<String>,
        /// Repository directory used when auto-detecting changed files.
        #[arg(long)]
        repo: Option<PathBuf>,
    },
    /// Deterministically rank Best-of-N evolution variant reports from a JSON file.
    Rank {
        /// Path to a JSON array of VariantReport objects.
        #[arg(long)]
        input: PathBuf,
    },
    /// Probe a canary health endpoint and roll back to Last-Known-Good on failure.
    Watchdog {
        /// Last-Known-Good Git commit SHA to roll back to if unhealthy.
        #[arg(long)]
        lkg: String,
        /// Candidate Git commit SHA currently being verified.
        #[arg(long)]
        candidate: String,
        /// HTTP health URL to probe (expects HTTP 2xx).
        #[arg(long, default_value = "http://127.0.0.1:3000/healthz")]
        health_url: String,
        /// Repository checkout directory to reset on rollback.
        #[arg(long, default_value = ".")]
        repo: PathBuf,
        /// Maximum time in milliseconds to wait for a healthy response.
        #[arg(long, default_value_t = 15_000)]
        timeout_ms: u64,
        /// Poll interval in milliseconds between health checks.
        #[arg(long, default_value_t = 500)]
        poll_interval_ms: u64,
    },
}

impl EvolveAction {
    pub async fn run(self, output: Output) -> Result<()> {
        match self {
            Self::Classify { files, repo } => {
                let paths = if files.is_empty() {
                    git_changed_files(repo.as_deref())?
                } else {
                    files
                };
                let report = classify_paths(&paths);
                output.show(&report, || {
                    println!(
                        "Tier: {} (human approval required: {})",
                        report.tier.as_str(),
                        report.requires_human_approval
                    );
                    if !report.protected_hits.is_empty() {
                        println!(
                            "Protected kernel hits: {}",
                            report.protected_hits.join(", ")
                        );
                    }
                    if !report.capability_cells.is_empty() {
                        println!("Capability cells: {}", report.capability_cells.join(", "));
                    }
                    if report.cross_cell_violation {
                        println!("Warning: cross-cell modification detected (escalated to L3).");
                    }
                })?;
            }
            Self::Rank { input } => {
                let raw = fs::read_to_string(&input)
                    .with_context(|| format!("failed to read {}", input.display()))?;
                let variants: Vec<VariantReport> = serde_json::from_str(&raw)
                    .with_context(|| format!("invalid variant JSON in {}", input.display()))?;
                let outcome = rank_variants(variants);
                output.show(&outcome, || {
                    if let Some(winner) = &outcome.winner {
                        println!(
                            "Winner: {} (branch: {}, tier: {}, warnings: {}, churn: {})",
                            winner.variant_id,
                            winner.branch,
                            winner.classification.tier.as_str(),
                            winner.warnings,
                            winner.churn
                        );
                    } else {
                        println!("No passing variant found.");
                    }
                    for item in &outcome.rejected {
                        println!("Rejected: {} ({})", item.variant_id, item.reason);
                    }
                })?;
            }
            Self::Watchdog {
                lkg,
                candidate,
                health_url,
                repo,
                timeout_ms,
                poll_interval_ms,
            } => {
                let config = WatchdogConfig {
                    lkg_sha: lkg,
                    candidate_sha: candidate,
                    health_timeout_ms: timeout_ms,
                    poll_interval_ms,
                };
                let client = reqwest::Client::builder()
                    .timeout(Duration::from_secs(2))
                    .build()
                    .context("failed to build watchdog HTTP client")?;
                let probe_url = health_url.clone();
                let rollback_repo = repo.clone();
                let outcome = verify_canary_or_rollback(
                    &config,
                    move || {
                        let client = client.clone();
                        let url = probe_url.clone();
                        async move {
                            match client.get(&url).send().await {
                                Ok(response) => Ok(response.status().is_success()),
                                Err(_) => Ok(false),
                            }
                        }
                    },
                    move |lkg_sha| async move { git_reset_to_lkg(&rollback_repo, &lkg_sha) },
                )
                .await?;
                output.show(&outcome, || match &outcome {
                    WatchdogOutcome::Healthy {
                        candidate_sha,
                        attempts,
                    } => {
                        println!("Canary {candidate_sha} healthy after {attempts} probe(s).");
                    }
                    WatchdogOutcome::RolledBack {
                        from_sha,
                        to_sha,
                        reason,
                        attempts,
                    } => {
                        println!(
                            "Rolled back {from_sha} -> {to_sha} after {attempts} probe(s): {reason}"
                        );
                    }
                })?;
            }
        }
        Ok(())
    }
}

fn git_changed_files(repo: Option<&std::path::Path>) -> Result<Vec<String>> {
    let mut cmd = Command::new("git");
    if let Some(dir) = repo {
        cmd.arg("-C").arg(dir);
    }
    let output = cmd
        .args(["diff", "--name-only", "HEAD"])
        .output()
        .context("failed to run git diff --name-only HEAD")?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        anyhow::bail!("git diff failed: {}", stderr.trim());
    }
    Ok(String::from_utf8_lossy(&output.stdout)
        .lines()
        .map(str::trim)
        .filter(|line| !line.is_empty())
        .map(str::to_owned)
        .collect())
}
