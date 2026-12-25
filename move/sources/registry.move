/// Thin Ice: a public list of scam message patterns.
///
/// A pattern is identified by a 32-byte hash. The message itself never goes
/// on-chain: only a fuzzy sketch (so reworded copies can be matched), a tactic
/// bitmask, the scam domain if there is one, and a pointer to a redacted report
/// on Walrus.
///
/// Each address gets one vote per pattern: report or dispute. Nobody, including
/// the publisher, can edit or remove a pattern.
module thin_ice::registry;

use std::string::String;
use sui::clock::Clock;
use sui::event;
use sui::table::{Self, Table};

const PATTERN_ID_LENGTH: u64 = 32;
const SKETCH_LENGTH: u64 = 64;
const MAX_DOMAIN_LENGTH: u64 = 253;
const MAX_BLOB_ID_LENGTH: u64 = 64;

#[error]
const EBadPatternId: vector<u8> = b"Pattern id must be 32 bytes";
#[error]
const EBadSketch: vector<u8> = b"Sketch must be 64 bytes";
#[error]
const EDomainTooLong: vector<u8> = b"Domain is longer than 253 bytes";
#[error]
const EBadBlobId: vector<u8> = b"Walrus blob id is missing or too long";
#[error]
const EAlreadyVoted: vector<u8> = b"This address already voted on this pattern";
#[error]
const EUnknownPattern: vector<u8> = b"No such pattern";
#[error]
const EPatternExists: vector<u8> = b"Pattern already exists, use confirm";

public struct Registry has key {
    id: UID,
    patterns: Table<vector<u8>, Pattern>,
}

public struct Pattern has store {
    sketch: vector<u8>,
    tactics: u32,
    domain: String,
    blob_id: String,
    first_reporter: address,
    created_ms: u64,
    reports: u64,
    disputes: u64,
    voters: Table<address, bool>,
}

/// Emitted once, when a pattern is first reported.
public struct PatternReported has copy, drop {
    pattern_id: vector<u8>,
    sketch: vector<u8>,
    tactics: u32,
    domain: String,
    blob_id: String,
    reporter: address,
    timestamp_ms: u64,
}

/// Emitted for every later vote. `is_scam` is false for a dispute.
public struct PatternVoted has copy, drop {
    pattern_id: vector<u8>,
    voter: address,
    is_scam: bool,
    reports: u64,
    disputes: u64,
    timestamp_ms: u64,
}

fun init(ctx: &mut TxContext) {
    transfer::share_object(Registry { id: object::new(ctx), patterns: table::new(ctx) });
}

/// Add a new scam pattern. The sender counts as its first reporter.
public fun report(
    registry: &mut Registry,
    pattern_id: vector<u8>,
    sketch: vector<u8>,
    tactics: u32,
    domain: String,
    blob_id: String,
    clock: &Clock,
    ctx: &mut TxContext,
) {
    assert!(pattern_id.length() == PATTERN_ID_LENGTH, EBadPatternId);
    assert!(sketch.length() == SKETCH_LENGTH, EBadSketch);
    assert!(domain.length() <= MAX_DOMAIN_LENGTH, EDomainTooLong);
    assert!(!blob_id.is_empty() && blob_id.length() <= MAX_BLOB_ID_LENGTH, EBadBlobId);
    assert!(!registry.patterns.contains(pattern_id), EPatternExists);

    let reporter = ctx.sender();
    let timestamp_ms = clock.timestamp_ms();
    let mut voters = table::new(ctx);
    voters.add(reporter, true);

    registry.patterns.add(pattern_id, Pattern {
        sketch,
        tactics,
        domain,
        blob_id,
        first_reporter: reporter,
        created_ms: timestamp_ms,
        reports: 1,
        disputes: 0,
        voters,
    });

    event::emit(PatternReported {
        pattern_id, sketch, tactics, domain, blob_id, reporter, timestamp_ms,
    });
}

/// "I got this one too."
public fun confirm(registry: &mut Registry, pattern_id: vector<u8>, clock: &Clock, ctx: &TxContext) {
    vote(registry, pattern_id, true, clock, ctx)
}

/// "This is not a scam." Keeps a false report from standing unchallenged.
public fun dispute(registry: &mut Registry, pattern_id: vector<u8>, clock: &Clock, ctx: &TxContext) {
    vote(registry, pattern_id, false, clock, ctx)
}

fun vote(
    registry: &mut Registry,
    pattern_id: vector<u8>,
    is_scam: bool,
    clock: &Clock,
    ctx: &TxContext,
) {
    assert!(registry.patterns.contains(pattern_id), EUnknownPattern);
    let voter = ctx.sender();
    let pattern = &mut registry.patterns[pattern_id];
    assert!(!pattern.voters.contains(voter), EAlreadyVoted);
    pattern.voters.add(voter, is_scam);
    if (is_scam) pattern.reports = pattern.reports + 1
    else pattern.disputes = pattern.disputes + 1;

    event::emit(PatternVoted {
        pattern_id,
        voter,
        is_scam,
        reports: pattern.reports,
        disputes: pattern.disputes,
        timestamp_ms: clock.timestamp_ms(),
    });
}

// === Reads, for wallets and other packages ===

public fun is_known(registry: &Registry, pattern_id: vector<u8>): bool {
    registry.patterns.contains(pattern_id)
}

/// Returns (reports, disputes), or (0, 0) for a pattern nobody has reported.
public fun tally(registry: &Registry, pattern_id: vector<u8>): (u64, u64) {
    if (!registry.patterns.contains(pattern_id)) return (0, 0);
    let pattern = &registry.patterns[pattern_id];
    (pattern.reports, pattern.disputes)
}

public fun pattern_count(registry: &Registry): u64 { registry.patterns.length() }

#[test_only]
public fun init_for_testing(ctx: &mut TxContext) { init(ctx) }
