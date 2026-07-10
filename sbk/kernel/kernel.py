from typing import Callable, Any, Dict
from sbk.governance.governor import Governor
from sbk.cryptography.hashchain import HashChain
from sbk.runtime.execution import ExecutionContext

class SystemBindingKernel:
    """The central execution contract across SWI."""
    def __init__(self):
        self.governor = Governor()
        self.hash_chain = HashChain()
        self.receipts = []

    def bind_and_execute(self, action: Callable, **kwargs) -> Dict[str, Any]:
        """
        Binds the execution, evaluates governance, executes the action,
        and generates a verifiable receipt.
        """
        ctx = ExecutionContext(action, kwargs, self.governor, self.hash_chain)
        receipt = ctx.execute()
        self.receipts.append(receipt)
        return receipt.to_dict()
        
    def get_system_state(self) -> dict:
        return {
            "latest_hash": self.hash_chain.get_latest_hash(),
            "total_executions": len(self.receipts)
        }
