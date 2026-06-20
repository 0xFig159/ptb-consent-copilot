#[allow(lint(self_transfer))]
module consent_copilot::consent_receipt;

use std::string::String;
use sui::event;
use sui::object::{Self, UID};
use sui::transfer;
use sui::tx_context::{Self, TxContext};

const STATUS_ACTIVE: u8 = 0;
const STATUS_REVOKED: u8 = 1;
const ENotAuthorized: u64 = 1;
const EAlreadyRevoked: u64 = 2;
const EInvalidRiskScore: u64 = 3;

public struct AdminCap has key, store {
    id: UID,
    total_receipts: u64,
}

public struct ConsentReceipt has key, store {
    id: UID,
    signer: address,
    ptb_hash: String,
    risk_score: u8,
    accepted_at: u64,
    summary_hash: String,
    status: u8,
}

public struct ConsentRecorded has copy, drop {
    receipt_id: ID,
    signer: address,
    ptb_hash: String,
    risk_score: u8,
    accepted_at: u64,
    summary_hash: String,
}

public struct ConsentRevoked has copy, drop {
    receipt_id: ID,
    revoked_by: address,
    revoked_at: u64,
}

fun init(ctx: &mut TxContext) {
    let admin = AdminCap {
        id: object::new(ctx),
        total_receipts: 0,
    };
    transfer::transfer(admin, tx_context::sender(ctx));
}

public fun mint(
    ptb_hash: String,
    risk_score: u8,
    summary_hash: String,
    ctx: &mut TxContext,
) {
    assert!(risk_score <= 100, EInvalidRiskScore);
    let receipt = ConsentReceipt {
        id: object::new(ctx),
        signer: tx_context::sender(ctx),
        ptb_hash,
        risk_score,
        accepted_at: tx_context::epoch_timestamp_ms(ctx),
        summary_hash,
        status: STATUS_ACTIVE,
    };
    event::emit(ConsentRecorded {
        receipt_id: object::id(&receipt),
        signer: receipt.signer,
        ptb_hash: receipt.ptb_hash,
        risk_score: receipt.risk_score,
        accepted_at: receipt.accepted_at,
        summary_hash: receipt.summary_hash,
    });
    transfer::transfer(receipt, tx_context::sender(ctx));
}

public fun revoke(
    receipt: &mut ConsentReceipt,
    ctx: &mut TxContext,
) {
    assert!(receipt.signer == tx_context::sender(ctx), ENotAuthorized);
    assert!(receipt.status == STATUS_ACTIVE, EAlreadyRevoked);
    receipt.status = STATUS_REVOKED;
    event::emit(ConsentRevoked {
        receipt_id: object::id(receipt),
        revoked_by: tx_context::sender(ctx),
        revoked_at: tx_context::epoch_timestamp_ms(ctx),
    });
}

public fun risk_score(receipt: &ConsentReceipt): u8 { receipt.risk_score }
public fun is_active(receipt: &ConsentReceipt): bool { receipt.status == STATUS_ACTIVE }
public fun signer_of(receipt: &ConsentReceipt): address { receipt.signer }
public fun ptb_hash(receipt: &ConsentReceipt): String { receipt.ptb_hash }
public fun summary_hash(receipt: &ConsentReceipt): String { receipt.summary_hash }
public fun accepted_at(receipt: &ConsentReceipt): u64 { receipt.accepted_at }

