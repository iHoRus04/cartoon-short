"""Thin episode forwarder to shared project/pipeline.py (zero code duplication)."""
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT_PIPELINE = os.path.abspath(os.path.join(HERE, "..", "..", "pipeline.py"))
raise SystemExit(subprocess.call([sys.executable, ROOT_PIPELINE, "--workdir", HERE, *sys.argv[1:]]))
