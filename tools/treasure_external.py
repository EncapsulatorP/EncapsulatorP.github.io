"""Public Lean sources in sibling repositories, pinned for offline site builds.

On 31 December 2026 the recursive default-branch trees of 20 public
EncapsulatorP repositories besides this one contained one Lean project.
Refresh the revision and module list together after reviewing its proof scope.
"""

_BASE = "https://github.com/EncapsulatorP/recaman/blob/7cea642edf8c98489ac30a7a63c8752f8aeb001b/lean/"
_MODULES = (
    "RecamanReturns.lean", "Tree.lean", "Runner.lean", "Small.lean",
    "SnapshotCheck.lean", "FiveHits.lean", "BandSeed.lean", "Band.lean", "Audit.lean",
)


def external_groups() -> list[dict]:
    """Keep remote module links separate from local paths checked by the builder."""
    return [dict(
        id="recaman-jumps", topic="recaman", priority=86,
        title="When has Recamán visited every integer from 1 to 10,163?",
        evidence="Lean · local build reported · two native_decide checks",
        why="The last value arrives at step 394,178,473,633,984. Two checks trust the Lean compiler and runtime. Whether every positive integer occurs remains open.",
        href=_BASE + "README.md", files=[], conditional=False,
        links=[dict(label=name, href=_BASE + name) for name in _MODULES] +
              [dict(label="Build report", href="https://github.com/EncapsulatorP/recaman/pull/12")],
    )]
