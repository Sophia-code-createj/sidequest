import { Link } from "react-router-dom";
import { EmptyState, PageHeading } from "../components/Shared";

export default function InvitesPage({ drafts, onUpdateDraft, onRemoveDraft }) {
  return (
    <div className="content-section top-section">
      <PageHeading title="Your invites">Say hi and suggest a plan.</PageHeading>
      <p className="section-note">
        These drafts stay on this device. Open one in your email app to send it;
        replies happen there.
      </p>
      {drafts.length ? (
        <div className="quest-grid">
          {drafts.map((draft) => (
            <article className="detail-panel invite-draft" key={draft.id}>
              <span className="category-pill">Draft</span>
              <h2>Invite {draft.name}</h2>
              <label htmlFor={`invite-note-${draft.id}`}>Short note</label>
              <textarea
                id={`invite-note-${draft.id}`}
                rows={4}
                maxLength={500}
                value={draft.note}
                onChange={(event) =>
                  onUpdateDraft(draft.id, event.target.value)
                }
              />
              <div className="invite-actions">
                {/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email) ? (
                  <a
                    className="primary-button"
                    href={`mailto:${encodeURIComponent(draft.email)}?subject=${encodeURIComponent("Want to meet up on campus?")}&body=${encodeURIComponent(draft.note)}`}
                  >
                    Open email draft
                  </a>
                ) : (
                  <p>No contact email shared.</p>
                )}
                <button
                  className="secondary-button"
                  type="button"
                  onClick={() => onRemoveDraft(draft.id)}
                  aria-label={`Remove invite draft for ${draft.name}`}
                >
                  Remove draft
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No invites yet"
          action={
            <Link className="primary-button" to="/">
              Browse people
            </Link>
          }
        >
          Open a student profile to start one.
        </EmptyState>
      )}
    </div>
  );
}
