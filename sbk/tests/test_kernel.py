import sys
import os
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')))

from sbk.kernel.kernel import SystemBindingKernel
from sbk.governance.policy import Policy
from sbk.replay.replay import ReplayEngine

def sample_action(x: int, y: int) -> int:
    return x + y

def test_kernel_execution():
    print("Initializing SWI System Binding Kernel...")
    kernel = SystemBindingKernel()
    
    policy = Policy("RequireArgs", {"required_keys": ["identity", "args"]})
    kernel.governor.add_policy(policy)
    
    print("Executing Action 1...")
    receipt1 = kernel.bind_and_execute(sample_action, x=5, y=10)
    print("Execution 1 Receipt Hash:", receipt1["receipt_hash"])
    
    print("Executing Action 2...")
    receipt2 = kernel.bind_and_execute(sample_action, x=10, y=20)
    print("Execution 2 Receipt Hash:", receipt2["receipt_hash"])
    
    print("\n--- Starting Deterministic Replay ---")
    replay_engine = ReplayEngine([receipt1, receipt2])
    assert replay_engine.replay_and_verify() == True
    print("Test Passed: Kernel execution and replay verified.")

if __name__ == "__main__":
    test_kernel_execution()
