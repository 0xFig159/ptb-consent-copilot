#[test_only]
module consent_copilot::consent_receipt_tests;

use sui::test_scenario;
use consent_copilot::consent_receipt::{Self, ConsentReceipt};

#[test]
fun test_mint_receipt() {
    let owner = @0xA11CE;
    let mut scenario = test_scenario::begin(owner);

    test_scenario::next_tx(&mut scenario, owner);
    {
        consent_receipt::mint(
            std::string::utf8(b"0xabc123"),
            25,
            std::string::utf8(b"0xdef456"),
            test_scenario::ctx(&mut scenario),
        );
    };

    test_scenario::next_tx(&mut scenario, owner);
    {
        let receipt = test_scenario::take_from_sender<ConsentReceipt>(&scenario);
        assert!(consent_receipt::risk_score(&receipt) == 25, 0);
        assert!(consent_receipt::is_active(&receipt), 1);
        assert!(consent_receipt::signer_of(&receipt) == owner, 2);
        test_scenario::return_to_sender(&scenario, receipt);
    };

    test_scenario::end(scenario);
}

#[test]
fun test_revoke_receipt() {
    let owner = @0xA11CE;
    let mut scenario = test_scenario::begin(owner);

    test_scenario::next_tx(&mut scenario, owner);
    {
        consent_receipt::mint(
            std::string::utf8(b"0xptb789"),
            50,
            std::string::utf8(b"0xsum012"),
            test_scenario::ctx(&mut scenario),
        );
    };

    test_scenario::next_tx(&mut scenario, owner);
    {
        let mut receipt = test_scenario::take_from_sender<ConsentReceipt>(&scenario);
        consent_receipt::revoke(&mut receipt, test_scenario::ctx(&mut scenario));
        assert!(!consent_receipt::is_active(&receipt), 0);
        test_scenario::return_to_sender(&scenario, receipt);
    };

    test_scenario::end(scenario);
}
