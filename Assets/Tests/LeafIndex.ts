import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {DC1StartShowsTargetAndBeat} from "./DC1StartShowsTargetAndBeat"
import {DC2RateAndCount} from "./DC2RateAndCount"
import {DC3SwitchRescuerReminder} from "./DC3SwitchRescuerReminder"
import {DC4StopShowsScoreCard} from "./DC4StopShowsScoreCard"
import {DC4bCycleEndShowsScoreCard} from "./DC4bCycleEndShowsScoreCard"
import {DC5BeforeStartOnlySetup} from "./DC5BeforeStartOnlySetup"
import {CaptureSwitchReminderHold} from "./CaptureSwitchReminderHold"
import {DC6PracticeAgain} from "./DC6PracticeAgain"
import {CaptureFullFlow} from "./CaptureFullFlow"

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {id: "dc1-start-target-beat", typename: DC1StartShowsTargetAndBeat.getTypeName()},
    {id: "dc2-rate-count", typename: DC2RateAndCount.getTypeName()},
    {id: "dc3-switch-rescuer", typename: DC3SwitchRescuerReminder.getTypeName()},
    {id: "dc4-stop-score-card", typename: DC4StopShowsScoreCard.getTypeName()},
    {id: "dc4b-cycle-end-score-card", typename: DC4bCycleEndShowsScoreCard.getTypeName()},
    {id: "dc5-before-start", typename: DC5BeforeStartOnlySetup.getTypeName()},
    {id: "capture-switch-reminder-hold", typename: CaptureSwitchReminderHold.getTypeName()},
    {id: "dc6-practice-again", typename: DC6PracticeAgain.getTypeName()},
    {id: "capture-full-flow", typename: CaptureFullFlow.getTypeName()},
  ]
}
