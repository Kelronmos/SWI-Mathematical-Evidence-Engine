from typing import Dict, Any

class Policy:
    def __init__(self, name: str, constraints: Dict[str, Any]):
        self.name = name
        self.constraints = constraints

    def evaluate(self, context: Dict[str, Any]) -> bool:
        for key in self.constraints.get("required_keys", []):
            if key not in context:
                return False
        return True
