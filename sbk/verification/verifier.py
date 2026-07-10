from sbk.receipts.receipt import Receipt
from sbk.cryptography.hashchain import generate_hash

class Verifier:
    @staticmethod
    def verify_receipt(receipt_dict: dict) -> bool:
        expected_hash = generate_hash({
            "execution_id": receipt_dict["execution_id"],
            "payload": receipt_dict["payload"],
            "parent_hash": receipt_dict["parent_hash"]
        })
        return expected_hash == receipt_dict["receipt_hash"]
