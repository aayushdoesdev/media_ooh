// v34: the six steps a request goes through, as a list. `reached` is how many steps are done (1 = request sent).
import { AFTER_STEPS } from './moments';

export default function Steps({ reached = 0, compact = false }: { reached?: number; compact?: boolean }) {
  return <ol className="in-steps" data-compact={compact ? '' : undefined}>
    {AFTER_STEPS.map((step, index) => <li key={step.title} data-state={index < reached ? 'done' : index === reached && reached > 0 ? 'next' : undefined} aria-current={index === reached - 1 ? 'step' : undefined}>
      <span className="in-step-no" aria-hidden="true">{index + 1}</span>
      <span className="in-step-body"><strong>{step.title}{index < reached && <span className="in-sr"> (done)</span>}</strong>{!compact && <span>{step.text}</span>}</span>
    </li>)}
  </ol>;
}
