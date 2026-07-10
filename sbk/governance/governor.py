from typing import Dict, Any, List
from .policy import Policy

class Governor:
    def __init__(self):
        self.policies: List[Policy] = []

    def add_policy(self, policy: Policy):
        self.policies.append(policy)

    def approve_execution(self, context: Dict[str, Any]) -> bool:
        for policy in self.policies:
            if not policy.evaluate(context):
                return False
        return True
