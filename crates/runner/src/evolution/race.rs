use super::{AutonomyTier, ClassificationReport, classify_paths};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct VariantReport {
    pub variant_id: String,
    pub branch: String,
    pub checks_passed: bool,
    pub warnings: u32,
    pub changed_files: Vec<String>,
    pub lines_added: u32,
    pub lines_removed: u32,
    pub weakened_tests: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RankedVariant {
    pub variant_id: String,
    pub branch: String,
    pub classification: ClassificationReport,
    pub warnings: u32,
    pub churn: u32,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RejectedVariant {
    pub variant_id: String,
    pub branch: String,
    pub reason: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RaceOutcome {
    pub winner: Option<RankedVariant>,
    pub ranked: Vec<RankedVariant>,
    pub rejected: Vec<RejectedVariant>,
}

/// Deterministically rank Best-of-N parallel evolution variants.
///
/// Rejection rules:
/// - Failed `base_sha` verification checks (`checks_passed == false`)
/// - Weakened/deleted tests (`weakened_tests == true`)
/// - Empty diff (`changed_files.is_empty()`)
///
/// Ranking order (lowest tuple wins):
/// 1. Fewer compiler/linter warnings
/// 2. Lower autonomy risk tier (`L1 < L2 < L3`)
/// 3. Smaller total diff churn (`lines_added + lines_removed`)
/// 4. Deterministic `variant_id` lexical tie-breaker
pub fn rank_variants(variants: Vec<VariantReport>) -> RaceOutcome {
    let mut ranked = Vec::new();
    let mut rejected = Vec::new();

    for variant in variants {
        if !variant.checks_passed {
            rejected.push(RejectedVariant {
                variant_id: variant.variant_id,
                branch: variant.branch,
                reason: "failed base_sha quality gate".into(),
            });
            continue;
        }
        if variant.weakened_tests {
            rejected.push(RejectedVariant {
                variant_id: variant.variant_id,
                branch: variant.branch,
                reason: "weakened or skipped existing tests".into(),
            });
            continue;
        }
        if variant.changed_files.is_empty() {
            rejected.push(RejectedVariant {
                variant_id: variant.variant_id,
                branch: variant.branch,
                reason: "empty diff".into(),
            });
            continue;
        }

        let classification = classify_paths(&variant.changed_files);
        let churn = variant.lines_added.saturating_add(variant.lines_removed);
        ranked.push(RankedVariant {
            variant_id: variant.variant_id,
            branch: variant.branch,
            classification,
            warnings: variant.warnings,
            churn,
        });
    }

    ranked.sort_by(|a, b| {
        (
            a.warnings,
            a.classification.tier,
            a.churn,
            a.variant_id.as_str(),
        )
            .cmp(&(
                b.warnings,
                b.classification.tier,
                b.churn,
                b.variant_id.as_str(),
            ))
    });

    let winner = ranked.first().cloned();
    RaceOutcome {
        winner,
        ranked,
        rejected,
    }
}

pub fn format_ledger_row(
    timestamp_utc: &str,
    proposal: &str,
    tier: AutonomyTier,
    total_variants: usize,
    outcome: &str,
    notes: &str,
) -> String {
    let clean = |s: &str| s.replace('|', "/").replace('\n', " ").trim().to_string();
    format!(
        "| {} | {} | {} | {} | {} | {} |",
        clean(timestamp_utc),
        clean(proposal),
        tier.as_str(),
        total_variants,
        clean(outcome),
        clean(notes),
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_failed_and_weakened_variants_and_picks_cleanest_winner() {
        let outcome = rank_variants(vec![
            VariantReport {
                variant_id: "v1-failed".into(),
                branch: "evolve/v1".into(),
                checks_passed: false,
                warnings: 0,
                changed_files: vec!["capabilities/health/index.ts".into()],
                lines_added: 20,
                lines_removed: 0,
                weakened_tests: false,
            },
            VariantReport {
                variant_id: "v2-weakened".into(),
                branch: "evolve/v2".into(),
                checks_passed: true,
                warnings: 0,
                changed_files: vec!["capabilities/health/index.ts".into()],
                lines_added: 10,
                lines_removed: 5,
                weakened_tests: true,
            },
            VariantReport {
                variant_id: "v3-noisy".into(),
                branch: "evolve/v3".into(),
                checks_passed: true,
                warnings: 2,
                changed_files: vec!["capabilities/health/index.ts".into()],
                lines_added: 15,
                lines_removed: 0,
                weakened_tests: false,
            },
            VariantReport {
                variant_id: "v4-minimal".into(),
                branch: "evolve/v4".into(),
                checks_passed: true,
                warnings: 0,
                changed_files: vec!["capabilities/health/index.ts".into()],
                lines_added: 30,
                lines_removed: 2,
                weakened_tests: false,
            },
            VariantReport {
                variant_id: "v5-bloated".into(),
                branch: "evolve/v5".into(),
                checks_passed: true,
                warnings: 0,
                changed_files: vec!["capabilities/health/index.ts".into()],
                lines_added: 240,
                lines_removed: 10,
                weakened_tests: false,
            },
        ]);

        assert_eq!(outcome.rejected.len(), 2);
        assert_eq!(outcome.ranked.len(), 3);
        let winner = outcome.winner.expect("expected winning variant");
        assert_eq!(winner.variant_id, "v4-minimal");
        assert_eq!(winner.classification.tier, AutonomyTier::L2CapabilityCell);
    }

    #[test]
    fn formats_markdown_ledger_row_safely() {
        let row = format_ledger_row(
            "2026-12-11T01:30:00Z",
            "Add | health cell",
            AutonomyTier::L2CapabilityCell,
            3,
            "v2-clean",
            "0 warnings\n32 lines",
        );
        assert_eq!(
            row,
            "| 2026-12-11T01:30:00Z | Add / health cell | L2 | 3 | v2-clean | 0 warnings 32 lines |"
        );
    }
}
