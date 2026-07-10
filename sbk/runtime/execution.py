from typing import Callable, Any, Dict
from sbk.binding.identity import generate_execution_identity
from sbk.cryptography.hashchain import HashChain
from sbk.governance.governor import Governor
from sbk.receipts.receipt import Receipt

class ExecutionContext:
    def __init__(self, action: Callable, kwargs: Dict[str, Any], governor: Governor, hash_chain: HashChain):
        self.action = action
        self.kwargs = kwargs
        self.governor = governor
        self.hash_chain = hash_chain
        self.identity = generate_execution_identity()

    def execute(self) -> Receipt:
        # 1. Binding & Identity
        context_data = {
            "identity": self.identity,
            "args": self.kwargs
        }
        
        # 2. Governance
        if not self.governor.approve_execution(context_data):
            raise PermissionError(f"Execution Denied by Governance. Context: {context_data}")
        
        # 3. Execution
        result = self.action(**self.kwargs)
        
        # 4. State Hashing & Receipt Generation
        state_data = {
            "result": result,
            "context": context_data
        }
        parent_hash = self.hash_chain.get_latest_hash()
        new_hash = self.hash_chain.add_node(state_data)
        
        receipt = Receipt(
            execution_id=self.identity["execution_id"],
            payload=state_data,
            parent_hash=parent_hash
        )
        return receipt
