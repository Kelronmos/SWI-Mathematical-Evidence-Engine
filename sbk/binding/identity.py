import uuid
import platform
import os
import sys

def generate_execution_identity() -> dict:
    """Generates a unique execution identity bound to the environment."""
    return {
        "execution_id": str(uuid.uuid4()),
        "repository": os.path.basename(os.getcwd()),
        "operating_system": platform.system(),
        "architecture": platform.machine(),
        "process_id": os.getpid(),
        "python_version": sys.version.split(" ")[0]
    }
