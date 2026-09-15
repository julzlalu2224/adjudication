<?php

namespace App\Services;

/**
 * Backend source of truth for what each adjudication stage *is* and what it
 * requires to be completed. Definitions are config (not per-case data); the
 * per-case checklist state lives in case_workflow_items.metadata.
 *
 * A stage with no checklist and no required documents completes freely — this
 * keeps all existing default stages working without configuration.
 *
 * `responsible_role` is the default "who owns this stage" label, consumed by
 * ResponsibilityService. A case's per-item `responsible_party` overrides it
 * when set. Values use official UK adjudication terminology (Referring Party,
 * Responding Party, Adjudicator, Adjudicator Nominating Body, Adjudication
 * Services) — this is a legal/operational role, not the client company (the
 * platform's customer), which may sit on either side of a given case.
 *
 * Rejoinder, Surrejoinder and Jurisdiction Challenge are conditional stages —
 * they often don't happen at all (no further submissions permitted / no
 * challenge raised). They deliberately have no `required_documents`, so a
 * case that skips them (marked `not_applicable` on the workflow item) is never
 * blocked; their checklist exists to record that the possibility was
 * considered, not to force a submission that may not exist.
 *
 * Shape per stage:
 *   [
 *     'summary'            => string,           // what is happening at this stage
 *     'responsible_role'   => ?string,           // default owner of this stage
 *     'checklist'          => [ ['key'=>..., 'label'=>..., 'action'=>...], ... ],
 *     'required_documents' => [ ['category'=>..., 'label'=>...], ... ],
 *   ]
 *
 * `action` is the imperative phrasing of a checklist item (e.g. "Issue Payment
 * Demand" for the declarative label "Payment demand sent to the paying
 * party"). NextActionService uses it to surface specific, useful actions
 * instead of generic "Complete: {stage}" text.
 */
class StageDefinitionService
{
    /**
     * Document categories a client (external collaborator) may upload
     * against. Staff may upload to any category. Shared by
     * CaseDocumentController (enforcement) and DashboardService (surfacing
     * "Action Required" — documents in these categories the client still
     * needs to provide).
     */
    public const CLIENT_UPLOAD_CATEGORIES = [
        'response', 'reply', 'rejoinder', 'surrejoinder', 'evidence', 'general',
    ];

    /**
     * @return array<string, array{summary:string,responsible_role:?string,checklist:array<int,array{key:string,label:string,action:string}>,required_documents:array<int,array{category:string,label:string}>}>
     */
    public function all(): array
    {
        return [
            'pre_adjudication' => [
                'summary' => 'Assess the dispute, confirm the right to adjudicate and prepare to serve notice.',
                'responsible_role' => 'Referring Party',
                'checklist' => [
                    ['key' => 'contract_reviewed', 'label' => 'Underlying contract reviewed and adjudication right confirmed', 'action' => 'Review Contract & Adjudication Right'],
                    ['key' => 'dispute_crystallised', 'label' => 'Dispute has crystallised', 'action' => 'Confirm Dispute Has Crystallised'],
                ],
                'required_documents' => [],
            ],
            'notice_of_adjudication' => [
                'summary' => 'Serve the Notice of Adjudication on the responding party to commence the adjudication.',
                'responsible_role' => 'Referring Party',
                'checklist' => [
                    ['key' => 'notice_drafted', 'label' => 'Notice of Adjudication drafted', 'action' => 'Draft Notice of Adjudication'],
                    ['key' => 'notice_served', 'label' => 'Notice served on the responding party', 'action' => 'Serve Notice of Adjudication'],
                ],
                'required_documents' => [
                    ['category' => 'notice', 'label' => 'Notice of Adjudication'],
                ],
            ],
            'nomination' => [
                'summary' => 'Request nomination of an adjudicator from the nominating body.',
                'responsible_role' => 'Adjudication Services',
                'checklist' => [
                    ['key' => 'nominating_body_selected', 'label' => 'Nominating body identified', 'action' => 'Select Adjudicator Nominating Body'],
                    ['key' => 'nomination_requested', 'label' => 'Nomination request submitted', 'action' => 'Submit Nomination Request'],
                ],
                'required_documents' => [],
            ],
            'adjudicator_appointment' => [
                'summary' => 'Confirm appointment of the adjudicator and terms.',
                'responsible_role' => 'Adjudicator Nominating Body',
                'checklist' => [
                    ['key' => 'adjudicator_confirmed', 'label' => 'Adjudicator appointment confirmed', 'action' => 'Confirm Adjudicator Appointment'],
                ],
                'required_documents' => [],
            ],
            'referral' => [
                'summary' => 'Serve the Referral and supporting evidence bundle on the adjudicator and responding party.',
                'responsible_role' => 'Referring Party',
                'checklist' => [
                    ['key' => 'referral_drafted', 'label' => 'Referral submission prepared', 'action' => 'Draft Referral Submission'],
                    ['key' => 'evidence_compiled', 'label' => 'Supporting evidence bundle compiled', 'action' => 'Compile Evidence Bundle'],
                    ['key' => 'referral_served', 'label' => 'Referral served within 7 days of the notice', 'action' => 'Serve Referral'],
                ],
                'required_documents' => [
                    ['category' => 'referral', 'label' => 'Referral submission'],
                ],
            ],
            'jurisdiction_challenge' => [
                'summary' => 'The responding party may challenge the adjudicator’s jurisdiction. Review and record the outcome before proceeding.',
                'responsible_role' => 'Responding Party',
                'checklist' => [
                    ['key' => 'challenge_reviewed', 'label' => 'Jurisdiction challenge reviewed (raised or waived)', 'action' => 'Review Jurisdiction Challenge'],
                    ['key' => 'position_recorded', 'label' => 'Position on jurisdiction recorded', 'action' => 'Record Jurisdiction Position'],
                ],
                'required_documents' => [],
            ],
            'response' => [
                'summary' => 'Receive and review the responding party’s Response.',
                'responsible_role' => 'Responding Party',
                'checklist' => [
                    ['key' => 'response_received', 'label' => 'Response received from responding party', 'action' => 'Await Response'],
                    ['key' => 'response_reviewed', 'label' => 'Response reviewed', 'action' => 'Review Response'],
                ],
                'required_documents' => [
                    ['category' => 'response', 'label' => 'Response document'],
                ],
            ],
            'reply' => [
                'summary' => 'Submit a Reply addressing matters raised in the Response.',
                'responsible_role' => 'Referring Party',
                'checklist' => [
                    ['key' => 'reply_drafted', 'label' => 'Reply prepared addressing matters raised in the Response', 'action' => 'Draft Reply'],
                    ['key' => 'reply_served', 'label' => 'Reply served on the adjudicator and respondent', 'action' => 'Serve Reply'],
                ],
                'required_documents' => [
                    ['category' => 'reply', 'label' => 'Reply document'],
                ],
            ],
            'rejoinder' => [
                'summary' => 'The responding party may submit a Rejoinder responding to the Reply, if permitted by the adjudicator.',
                'responsible_role' => 'Responding Party',
                'checklist' => [
                    ['key' => 'rejoinder_permitted', 'label' => 'Confirmed whether the adjudicator has permitted a Rejoinder', 'action' => 'Confirm Rejoinder Permitted'],
                    ['key' => 'rejoinder_received', 'label' => 'Rejoinder received (if permitted)', 'action' => 'Await Rejoinder'],
                ],
                'required_documents' => [],
            ],
            'surrejoinder' => [
                'summary' => 'A final Surrejoinder may be submitted where the adjudicator allows a further round of submissions.',
                'responsible_role' => 'Referring Party',
                'checklist' => [
                    ['key' => 'surrejoinder_permitted', 'label' => 'Confirmed whether the adjudicator has permitted a Surrejoinder', 'action' => 'Confirm Surrejoinder Permitted'],
                    ['key' => 'surrejoinder_received', 'label' => 'Surrejoinder received (if permitted)', 'action' => 'Await Surrejoinder'],
                ],
                'required_documents' => [],
            ],
            'decision' => [
                'summary' => 'The adjudicator issues a binding decision.',
                'responsible_role' => 'Adjudicator',
                'checklist' => [
                    ['key' => 'decision_received', 'label' => 'Decision received from adjudicator', 'action' => 'Await Decision'],
                    ['key' => 'parties_notified', 'label' => 'Parties notified of the decision', 'action' => 'Notify Parties of Decision'],
                ],
                'required_documents' => [
                    ['category' => 'decision', 'label' => 'Decision document'],
                ],
            ],
            'payment_demand' => [
                'summary' => 'Demand payment from the paying party in accordance with the decision.',
                'responsible_role' => 'Referring Party',
                'checklist' => [
                    ['key' => 'demand_drafted', 'label' => 'Payment demand letter prepared', 'action' => 'Draft Payment Demand'],
                    ['key' => 'demand_sent', 'label' => 'Payment demand sent to the paying party', 'action' => 'Issue Payment Demand'],
                ],
                'required_documents' => [],
            ],
            'enforcement' => [
                'summary' => 'Pursue payment and, if required, enforce the decision.',
                'responsible_role' => 'Referring Party',
                'checklist' => [
                    ['key' => 'payment_demanded', 'label' => 'Payment demanded following the decision', 'action' => 'Pursue Payment'],
                ],
                'required_documents' => [],
            ],
            'closed' => [
                'summary' => 'The case is concluded.',
                'responsible_role' => null,
                'checklist' => [
                    ['key' => 'outcome_recorded', 'label' => 'Case outcome recorded (decision, settlement or withdrawal)', 'action' => 'Record Decision Outcome'],
                    ['key' => 'documents_archived', 'label' => 'Final documents archived', 'action' => 'Archive Final Documents'],
                ],
                'required_documents' => [],
            ],
        ];
    }

    /**
     * @return array{summary:string,responsible_role:?string,checklist:array<int,array{key:string,label:string}>,required_documents:array<int,array{category:string,label:string}>}
     */
    public function for(string $stageKey): array
    {
        return $this->all()[$stageKey] ?? [
            'summary' => '',
            'responsible_role' => null,
            'checklist' => [],
            'required_documents' => [],
        ];
    }
}
