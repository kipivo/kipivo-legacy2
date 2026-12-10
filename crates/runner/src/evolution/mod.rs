pub mod race;
pub mod watchdog;

use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

/// Protected kernel paths defined in `SOUL.md`. Any candidate touching these
/// requires L3 human approval before merge.
pub const PROTECTED_KERNEL_PATHS: &[&str] = &[
    "SOUL.md",
    ".kipivo.toml",
    "AGENTS.md",
    "ARCHITECTURE.md",
    ".oxlintrc.json",
    "scripts/check-policy.ts",
    "crates/runner/",
    "packages/db/src/schema/",
    "apps/api/src/auth/",
    ".github/workflows/",
];

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum AutonomyTier {
    L1AutoSafe,
    L2CapabilityCell,
    L3KernelProtected,
}

impl AutonomyTier {
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::L1AutoSafe => "L1",
            Self::L2CapabilityCell => "L2",
            Self::L3KernelProtected => "L3",
        }
    }

    pub const fn requires_human_approval(self) -> bool {
        matches!(self, Self::L3KernelProtected)
    }
}

/// Pre-execution decision verdict (proactive harness attention gate).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DecisionVerdict {
    Act,
    Wait,
    Log,
    AskHuman,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ClassificationReport {
    pub tier: AutonomyTier,
    pub requires_human_approval: bool,
    pub protected_hits: Vec<String>,
    pub capability_cells: Vec<String>,
    pub cross_cell_violation: bool,
}

fn normalize_repo_path(path: &str) -> String {
    let trimmed = path.trim().replace('\\', "/");
    trimmed.strip_prefix("./").unwrap_or(&trimmed).to_string()
}

fn is_protected_kernel_path(path: &str) -> bool {
    PROTECTED_KERNEL_PATHS.iter().any(|rule| {
        if rule.ends_with('/') {
            path.starts_with(rule)
        } else {
            path == *rule
        }
    })
}

fn is_l1_auto_safe_path(path: &str) -> bool {
    if matches!(path, "MEMORY.md" | "EVOLUTION_LOG.md") {
        return true;
    }
    if path.starts_with("SKILLS/") || path.starts_with("memory/") {
        return true;
    }
    let file_name = path.rsplit('/').next().unwrap_or(path);
    file_name.contains(".test.") || file_name.ends_with("_test.rs")
}

fn capability_cell_name(path: &str) -> Option<&str> {
    let rest = path.strip_prefix("capabilities/")?;
    let mut segments = rest.split('/');
    let cell = segments.next()?;
    let has_child = segments.next().is_some();
    if has_child && !cell.is_empty() && !cell.starts_with('.') {
        Some(cell)
    } else {
        None
    }
}

/// Classify a set of modified repository paths against `SOUL.md` autonomy tiers.
/// Enforces single-cell blast radius: touching more than one `capabilities/<name>/`
/// directory escalates to `L3KernelProtected`.
pub fn classify_paths<I, S>(paths: I) -> ClassificationReport
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    let mut protected_hits = Vec::new();
    let mut cells = BTreeSet::new();
    let mut has_non_l1 = false;
    let mut has_non_cell_code = false;

    for raw in paths {
        let path = normalize_repo_path(raw.as_ref());
        if path.is_empty() {
            continue;
        }
        if is_protected_kernel_path(&path) {
            protected_hits.push(path);
            has_non_l1 = true;
            continue;
        }
        if let Some(cell) = capability_cell_name(&path) {
            cells.insert(cell.to_string());
            has_non_l1 = true;
            continue;
        }
        if !is_l1_auto_safe_path(&path) {
            has_non_l1 = true;
            has_non_cell_code = true;
        }
    }

    let cross_cell_violation = cells.len() > 1;
    let tier = if !protected_hits.is_empty() || cross_cell_violation || has_non_cell_code {
        AutonomyTier::L3KernelProtected
    } else if !cells.is_empty() {
        AutonomyTier::L2CapabilityCell
    } else if has_non_l1 {
        AutonomyTier::L3KernelProtected
    } else {
        AutonomyTier::L1AutoSafe
    };

    ClassificationReport {
        tier,
        requires_human_approval: tier.requires_human_approval(),
        protected_hits,
        capability_cells: cells.into_iter().collect(),
        cross_cell_violation,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classifies_memory_and_additive_tests_as_l1() {
        let report = classify_paths([
            "MEMORY.md",
            "memory/build-cache.md",
            "SKILLS/triage/SKILL.md",
            "apps/api/src/runs.test.ts",
        ]);
        assert_eq!(report.tier, AutonomyTier::L1AutoSafe);
        assert!(!report.requires_human_approval);
        assert!(report.protected_hits.is_empty());
    }

    #[test]
    fn classifies_single_capability_cell_as_l2() {
        let report = classify_paths([
            "capabilities/dep-health/manifest.json",
            "capabilities/dep-health/index.ts",
            "capabilities/dep-health/index.test.ts",
            "MEMORY.md",
        ]);
        assert_eq!(report.tier, AutonomyTier::L2CapabilityCell);
        assert!(!report.requires_human_approval);
        assert_eq!(report.capability_cells, vec!["dep-health"]);
        assert!(!report.cross_cell_violation);
    }

    #[test]
    fn escalates_cross_cell_or_kernel_edits_to_l3() {
        let cross_cell = classify_paths([
            "capabilities/cell-a/index.ts",
            "capabilities/cell-b/index.ts",
        ]);
        assert_eq!(cross_cell.tier, AutonomyTier::L3KernelProtected);
        assert!(cross_cell.cross_cell_violation);
        assert!(cross_cell.requires_human_approval);

        let kernel = classify_paths(["./crates/runner/src/daemon/mod.rs", "SOUL.md"]);
        assert_eq!(kernel.tier, AutonomyTier::L3KernelProtected);
        assert_eq!(
            kernel.protected_hits,
            vec!["crates/runner/src/daemon/mod.rs", "SOUL.md"]
        );
    }
}
