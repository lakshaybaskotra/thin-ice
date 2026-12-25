#[test_only]
module thin_ice::registry_tests;

use sui::clock;
use sui::test_scenario::{Self as ts, Scenario};
use thin_ice::registry::{Self, Registry};

const ALICE: address = @0xA;
const BOB: address = @0xB;
const CAROL: address = @0xC;

fun bytes(value: u8, length: u64): vector<u8> {
    vector::tabulate!(length, |_| value)
}

fun report_as(scenario: &mut Scenario, who: address, id: vector<u8>, sketch: vector<u8>, blob: vector<u8>) {
    scenario.next_tx(who);
    let mut registry = scenario.take_shared<Registry>();
    let clock = clock::create_for_testing(scenario.ctx());
    registry.report(
        id, sketch, 5, b"slush-migrate.app".to_string(), blob.to_string(), &clock, scenario.ctx(),
    );
    clock.destroy_for_testing();
    ts::return_shared(registry);
}

fun vote_as(scenario: &mut Scenario, who: address, id: vector<u8>, is_scam: bool) {
    scenario.next_tx(who);
    let mut registry = scenario.take_shared<Registry>();
    let clock = clock::create_for_testing(scenario.ctx());
    if (is_scam) registry.confirm(id, &clock, scenario.ctx())
    else registry.dispute(id, &clock, scenario.ctx());
    clock.destroy_for_testing();
    ts::return_shared(registry);
}

fun setup(): Scenario {
    let mut scenario = ts::begin(ALICE);
    registry::init_for_testing(scenario.ctx());
    scenario
}

#[test]
fun counts_reports_and_disputes() {
    let mut s = setup();
    let id = bytes(1, 32);
    report_as(&mut s, ALICE, id, bytes(2, 64), b"blob");
    vote_as(&mut s, BOB, id, true);
    vote_as(&mut s, CAROL, id, false);
    s.next_tx(ALICE);
    let registry = s.take_shared<Registry>();
    let (reports, disputes) = registry.tally(id);
    assert!(reports == 2 && disputes == 1);
    assert!(registry.is_known(id) && registry.pattern_count() == 1);
    let (none, zero) = registry.tally(bytes(9, 32));
    assert!(none == 0 && zero == 0);
    ts::return_shared(registry);
    s.end();
}

#[test, expected_failure(abort_code = registry::EAlreadyVoted)]
fun reporter_cannot_confirm_own_report() {
    let mut s = setup();
    report_as(&mut s, ALICE, bytes(1, 32), bytes(2, 64), b"blob");
    vote_as(&mut s, ALICE, bytes(1, 32), true);
    abort 0
}

#[test, expected_failure(abort_code = registry::EAlreadyVoted)]
fun voter_cannot_vote_both_ways() {
    let mut s = setup();
    report_as(&mut s, ALICE, bytes(1, 32), bytes(2, 64), b"blob");
    vote_as(&mut s, BOB, bytes(1, 32), true);
    vote_as(&mut s, BOB, bytes(1, 32), false);
    abort 0
}

#[test, expected_failure(abort_code = registry::EPatternExists)]
fun same_pattern_cannot_be_overwritten() {
    let mut s = setup();
    report_as(&mut s, ALICE, bytes(1, 32), bytes(2, 64), b"blob");
    report_as(&mut s, BOB, bytes(1, 32), bytes(3, 64), b"other");
    abort 0
}

#[test, expected_failure(abort_code = registry::EUnknownPattern)]
fun cannot_vote_on_unknown_pattern() {
    let mut s = setup();
    vote_as(&mut s, BOB, bytes(7, 32), true);
    abort 0
}

#[test, expected_failure(abort_code = registry::EBadPatternId)]
fun rejects_short_pattern_id() {
    let mut s = setup();
    report_as(&mut s, ALICE, bytes(1, 31), bytes(2, 64), b"blob");
    abort 0
}

#[test, expected_failure(abort_code = registry::EBadSketch)]
fun rejects_bad_sketch() {
    let mut s = setup();
    report_as(&mut s, ALICE, bytes(1, 32), bytes(2, 63), b"blob");
    abort 0
}

#[test, expected_failure(abort_code = registry::EBadBlobId)]
fun rejects_missing_evidence() {
    let mut s = setup();
    report_as(&mut s, ALICE, bytes(1, 32), bytes(2, 64), b"");
    abort 0
}
