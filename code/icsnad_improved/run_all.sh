#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
export OPENBLAS_NUM_THREADS=1
export OMP_NUM_THREADS=1
python code/icsnad_improved/run_models.py
python code/icsnad_improved/ablation.py
python code/icsnad_improved/leave_pattern_out.py
python code/icsnad_improved/transfer_diagnostic.py
