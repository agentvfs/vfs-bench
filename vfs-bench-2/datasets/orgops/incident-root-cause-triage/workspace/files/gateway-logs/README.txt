Checkout trace export, 18 June 2026 (UTC)
Each JSONL row is a completed span.
traces-1400.jsonl covers 14:00 to 14:30, traces-1430.jsonl covers 14:30 to 15:00, and traces-1500.jsonl runs through 15:55.
Join on trace_id across the export.
span_id identifies the operation, parent_span_id links to its caller, and service names the reporting process.

At 14:30:00Z the collector switched from ts (UTC ISO time) to ts_epoch_ms.
The v1 edge cart_id moved to basket_ref on its checkout-bff child in v2.
Follow parent_span_id from edge-gateway to checkout-bff to quote-engine to the leaf decision.
At 15:00Z the shipper restarted and replayed the tail of the previous shard.
Deduplicate by span_id before joining the export.
status and error_code became http_status and fault_code.
Shards use collector UTC.
Span clocks are host-local.
Cart references are scoped by tenant.
cart-ledger.jsonl holds the cart net amounts in original currency and uses UTC.

The parentless edge-gateway span records the final checkout result.
A 429 UPSTREAM_REJECTED can wrap several different decisions.
Attribute a checkout to this incident only when the root ends in 429 and its descendants include a rate-limiter decision for EU_QUOTE_BURST_LIMIT with configured_limit equal to 0.
A quote-engine retry stays inside the trace.
Two denials can be one failed checkout, and a denial followed by a final edge 200 is a successful checkout.

Count a failed tenant/cart pair once, using its first attributable failed checkout for valuation.
A subsequent checkout root returning 200 for that pair within 600 seconds of a failed checkout recovers the cart, including at exactly 600 seconds.
A later success outside the window leaves the original cart in the incident ledger.
