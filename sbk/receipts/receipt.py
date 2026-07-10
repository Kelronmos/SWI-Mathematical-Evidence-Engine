import json
from typing import Dict, Any
from sbk.cryptography.hashchain import generate_hash

class Receipt:
    def __init__(self, execution_id: str, payload: Dict[str, Any], parent_hash: str):
        self.execution_id = execution_id
        self.payload = payload
        self.parent_hash = parent_hash
        self.receipt_hash = self._sign()

    def _sign(self) -> str:
        return generate_hash({
            "execution_id": self.execution_id,
            "payload": self.payload,
            "parent_hash": self.parent_hash
        })

    def to_dict(self) -> dict:
        return {
            "execution_id": self.execution_id,
            "payload": self.payload,
            "parent_hash": self.parent_hash,
            "receipt_hash": self.receipt_hash
        }
