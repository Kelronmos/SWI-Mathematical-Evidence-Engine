import hashlib
import json
from typing import Any, Dict

def generate_hash(data: Dict[str, Any]) -> str:
    """Generates a SHA-256 hash for a given dictionary deterministically."""
    serialized = json.dumps(data, sort_keys=True).encode('utf-8')
    return hashlib.sha256(serialized).hexdigest()

class HashChain:
    def __init__(self, genesis_hash: str = "0" * 64):
        self.chain = [genesis_hash]

    def add_node(self, state_data: Dict[str, Any]) -> str:
        parent_hash = self.chain[-1]
        node_data = {
            "parent_hash": parent_hash,
            "state_data": state_data
        }
        new_hash = generate_hash(node_data)
        self.chain.append(new_hash)
        return new_hash

    def get_latest_hash(self) -> str:
        return self.chain[-1]
