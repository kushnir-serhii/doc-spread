# Extraction eval report: baseline

Documents: 43, repeats: 2, started: 2026-12-03T23:15:06Z, git: a8345b279f, dataset hash: 043b1c64150b, prompt hash: 16625411ef34

## Summary

| metric | haiku |
| --- | --- |
| documents | 43 |
| model id | claude-haiku-5-5 |
| fieldAccuracy | 0.9699 |
| documentExactMatch | 0.8816 |
| classificationAccuracy | 1.0000 |
| hallucinationRate | 0.0029 |
| missRate | 0.0016 |
| ece | 0.0749 |
| verifiedPrecision | 0.9986 |
| errorCatchRate | 0.9597 |
| costUsdMean | 0.003741 |
| costUsd total | 0.321741 |

## How to read

- **Values** are scalar fields and table cells, each scored `correct`, `wrong`, `missed` (truth has a value, prediction empty), `hallucinated` (truth empty, prediction has a value) or `correct_absent` (both empty). Distractor documents have no values.
- **Field accuracy** = (correct + correct_absent) / all values. By field, table cells are `<field>.<column>`; by tag, a value counts under every tag of its document.
- **Document exact match** = share of documents with an expected type whose every required scalar field is correct (table cells ignored).
- **Classification accuracy** = share of all documents (distractors included) classified correctly. A distractor is correct when left unclassified.
- **Hallucination rate** = hallucinated / values whose truth is empty. **Miss rate** = missed / values whose truth has a value.
- **Calibration** covers values that have a prediction; a value is right when `correct`. **ECE** = sum over bins of (n bin / N) x |accuracy - mean confidence|; lower is better.
- **Verified precision** = of values at or above 0.9 (`LOW_CONFIDENCE`, which the app shows as fine), the share that is correct.
- **Error-catch rate** = of wrong or hallucinated values, the share the app flags (confidence below 0.9).
- **Cost** per document = sum of its calls. **Latency** excludes calls that ended in `error`.
- **Rates** are fractions between 0 and 1. A rate with nothing to divide by shows `n/a`.
- **Difference** (in comparisons) = second minus first; cost ratio = second mean cost / first mean cost.

## Field accuracy

| model | overall | correct | wrong | missed | hallucinated | correct_absent |
| --- | --- | --- | --- | --- | --- | --- |
| haiku | 0.9699 | 4706 | 148 | 8 | 1 | 349 |

### By field

| field | haiku |
| --- | --- |
| due_date | 1.0000 |
| gross_total | 0.8800 |
| invoice_number | 1.0000 |
| issue_date | 1.0000 |
| items | 1.0000 |
| items.description | 1.0000 |
| items.price | 0.9091 |
| items.quantity | 1.0000 |
| line_items | 1.0000 |
| line_items.description | 1.0000 |
| line_items.gross | 0.9466 |
| line_items.net | 0.9466 |
| line_items.quantity | 1.0000 |
| line_items.unit | 1.0000 |
| line_items.unit_net | 0.9466 |
| line_items.vat | 0.9466 |
| line_items.vat_rate | 1.0000 |
| merchant | 1.0000 |
| merchant_tax_id | 0.9231 |
| net_total | 0.8800 |
| payment_method | 0.8462 |
| payment_term_days | 1.0000 |
| receipt_date | 1.0000 |
| sale_date | 1.0000 |
| supplier_name | 1.0000 |
| supplier_tax_id | 1.0000 |
| tax_total | 0.7308 |
| total | 0.8846 |
| vat_total | 0.8800 |

![Accuracy by field](charts/accuracy_by_field.png)

### By document type

| type | haiku |
| --- | --- |
| invoice | 0.9723 |
| receipt | 0.9479 |

### By tag

| tag | haiku |
| --- | --- |
| chf | 0.9943 |
| computed-not-printed | 0.9926 |
| date-dmy | 0.9772 |
| date-iso | 0.9428 |
| date-localized-month | 0.9985 |
| date-long | 0.9980 |
| date-mdy | 0.9205 |
| eur | 0.9986 |
| gbp | 1.0000 |
| jpg | 0.9360 |
| jpy | 0.5490 |
| lang-de | 0.9929 |
| lang-en | 0.9480 |
| lang-es | 0.9916 |
| lang-fr | 1.0000 |
| lang-pl | 1.0000 |
| lang-sv | 1.0000 |
| layout-a | 0.9113 |
| layout-b | 0.9912 |
| layout-c | 1.0000 |
| missing-optional | 0.9669 |
| mock-sample | 1.0000 |
| multi-page | 1.0000 |
| no-currency | 0.9831 |
| photo | 0.9479 |
| photo-hard | 0.9069 |
| photo-light | 0.9855 |
| photo-medium | 0.9552 |
| png | 1.0000 |
| scanned | 1.0000 |
| sek | 1.0000 |
| text-pdf | 0.9674 |
| usd | 1.0000 |

## Document exact match

| model | documentExactMatch |
| --- | --- |
| haiku | 0.8816 |

## Classification

| model | classificationAccuracy |
| --- | --- |
| haiku | 1.0000 |

### Confusion: haiku (rows expected, columns predicted)

| expected | invoice | receipt | unclassified |
| --- | --- | --- | --- |
| invoice | 50 | 0 | 0 |
| none | 0 | 0 | 10 |
| receipt | 0 | 26 | 0 |

## Hallucination and miss rates

| model | hallucinationRate | missRate |
| --- | --- | --- |
| haiku | 0.0029 | 0.0016 |

## Calibration

| model | ece | verifiedPrecision | errorCatchRate |
| --- | --- | --- | --- |
| haiku | 0.0749 | 0.9986 | 0.9597 |

### Reliability: haiku

| confidence bin | count | mean confidence | accuracy |
| --- | --- | --- | --- |
| 0 to 0.5 | 0 | n/a | n/a |
| 0.5 to 0.7 | 489 | 0.5031 | 0.7157 |
| 0.7 to 0.9 | 145 | 0.8133 | 0.9724 |
| 0.9 to 0.97 | 3879 | 0.9400 | 0.9987 |
| 0.97 to 1 | 342 | 0.9722 | 0.9971 |

![Reliability diagram](charts/reliability.png)

## Cost and latency

| model | mean | p50 | p95 | total |
| --- | --- | --- | --- | --- |
| haiku | 0.003741 | 0.002908 | 0.009884 | 0.321741 |

Latency in ms (p50 / p95):

| model | ocr | classify | extract | total |
| --- | --- | --- | --- | --- |
| haiku | 798.5 / 3731.8 | 951.0 / 1667.2 | 13188.0 / 43828.5 | 16294.0 / 46766.0 |

![Cost vs accuracy](charts/cost_vs_accuracy.png)

## Opus vs Haiku

Needs exactly two models (or opus and haiku); this run has haiku.

## Spread across repeats

### haiku

| metric | min | max | std |
| --- | --- | --- | --- |
| fieldAccuracy | 0.9693 | 0.9705 | 0.0008 |
| documentExactMatch | 0.8684 | 0.8947 | 0.0186 |
| classificationAccuracy | 1.0000 | 1.0000 | 0.0000 |
| hallucinationRate | 0.0000 | 0.0057 | 0.0040 |
| missRate | 0.0016 | 0.0016 | 0.0000 |
| ece | 0.0734 | 0.0763 | 0.0021 |
| verifiedPrecision | 0.9986 | 0.9986 | 0.0000 |
| errorCatchRate | 0.9589 | 0.9605 | 0.0011 |
| costUsdMean | 0.003705 | 0.003777 | 0.000051 |

