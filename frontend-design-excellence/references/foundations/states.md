# Journeys and states

Design the journey (entry, goal, exit, return), then every state along it. The happy screen is one state of many.

## Contents
1. Before building: the state matrix
2. Loading
3. Empty, success, failure
4. Offline, retry, stale, concurrent, session
5. Permission
6. Forms and validation
7. Undo vs confirm
8. Long content and large data
9. Copy patterns
10. Code: delayed skeleton, optimistic update with undo, error summary

## 1. State matrix
Fill one per view or async action, before code. "n/a" needs a reason.

```
View/action:            Who (roles):            Data source:
State          Trigger              User sees            User can do      Exit to
first use      no records ever
cleared        user finished/removed all
no results     filters/search
loading        first load
refreshing     has old data
partial        some sources failed
error          all failed
offline        
stale          older than ___
forbidden      role lacks access
long/huge      200-char name, 10k rows
conflict       changed elsewhere
expired        session ended mid-task
success        action done
```

## 2. Loading
Defaults, from response-time behaviour rather than a standard:

| Wait | Show |
|---|---|
| under 300ms | nothing new (disable the trigger to stop double submits) |
| 300ms to a few seconds, known layout | skeleton in the final geometry |
| short action on a control | spinner or label inside the control, width fixed |
| over ~10s | real progress or named steps, cancel, and permission to leave |

Do not use a skeleton when: the layout is unknown (search results that may be empty), old data exists (keep it and mark refreshing), the wait is usually instant, or it is an action rather than content. Skeletons with invented row counts that collapse to "nothing here" read as data loss. Render each region independently so one slow source does not blank the page.

## 3. Empty, success, failure
- **First use:** show what one real entry looks like and let the user create it in place; offer import or sample data (labelled).
- **No results:** echo the query and active filters; one action to clear; offer to create what was searched.
- **Cleared:** it is an achievement or an end, not onboarding. Say so briefly, no upsell.
- **Success:** show the result where it lives (the new row, highlighted). A toast only when the result is off screen. Irreversible or money actions get a persistent receipt with reference and next step.
- **Error:** what failed, whether anything was saved, what to do now. Keep the user's input. Include a reference ID for support; put the technical detail behind a disclosure.
- **Partial failure:** say how many succeeded, list the failures with reasons, retry only the failures. Never report a batch as done when one item failed. Label totals computed from partial data.

## 4. Offline, retry, stale, concurrent, session
- **Offline:** `navigator.onLine === false` is reliable for "no network"; `true` proves nothing, so judge by request results. Keep reading cached data, queue writes visibly ("2 changes waiting"), block only what truly needs the server.
- **Retry:** automatic only for safe or idempotent requests (send an idempotency key for writes) and retryable failures (network, 429, 502–504). Exponential backoff with jitter (about 1s, 2s, 4s, cap 30s), honour `Retry-After`. Show it: "Can't reach the server. Trying again in 8s" plus "Try now". Stop after a few attempts and hand control back. Announce the state change, not each second.
- **Stale:** show "Updated 14:05" when age matters; refetch on focus and reconnect; never silently swap rows under the pointer.
- **Concurrent edits:** send a version or ETag; on mismatch show both values and who changed it, let the user choose. Never last-write-wins on text or money without saying.
- **Session expiry:** warn before a time limit and allow extending (WCAG 2.2.1); on expiry, re-authenticate in place and then replay or restore the draft. Never redirect to login and discard a form. Clear private content from screen if the device may be shared.

## 5. Permission
Two different problems:

| | Role permission | OS or browser permission |
|---|---|---|
| Who fixes it | an admin | the user, in settings |
| Show | what is restricted, which role grants it, who to ask | why it is needed, the steps to re-enable, a manual alternative |
| Avoid | a blank page or a 404-looking error (except when existence is secret) | prompting on load; asking again in a loop after denial |

Ask for OS permission in response to the action that needs it. A denied prompt often cannot be shown again, so explain before triggering it. Hide actions a role can never use; disable with a visible reason those it could get.

## 6. Forms and validation
- Validate on blur once the field has a value, then live while fixing an existing error. Never flag a field while first typing.
- Keep submit enabled; on submit show a summary plus inline errors and move focus to the summary.
- Server errors map to the same summary and fields; non-field errors appear in the summary without a link.
- Keep every value on failure, including file picks where possible. Accept paste and autofill; set `autocomplete`, `inputmode`.
- Do not ask twice for what was given in the same process (WCAG 3.3.7).
- Long forms: save drafts, name the steps, allow back without loss.

## 7. Undo vs confirm
Default to undo: act now, offer reversal. Confirm only when reversal is impossible or costly (send money, publish, delete an account, affect other people). Confirmation names the object and count, and the button repeats the verb ("Delete 12 invoices", not "OK"). Destructive is not the default focus. Type-the-name only for catastrophic, rare actions. Routine confirmations get clicked through and protect nothing. Undo must not exist only in a vanishing toast: also offer trash or history.

## 8. Long content and large data
Test with a 200-character unbroken name, German or Hindi strings, zero, negative and huge numbers, one item, 10,000 items, a missing image. Wrap or `min-width: 0` plus ellipsis with the full value reachable by keyboard and touch (not `title` alone). Large sets: paginate when position matters and must be linkable; "load more" for browsing; virtualise only when rendered rows are measurably slow (`references/performance/performance.md`), and keep find, selection and screen readers working. State the scope of "select all".

## 9. Copy patterns

| Situation | Bad | Good |
|---|---|---|
| Error | "Something went wrong" | "Couldn't save the invoice. Your changes are still here. Try again." |
| Validation | "Invalid input" | "Enter a date after 1 Dec 2026" |
| Empty | "No data" | "No expenses in December. Add one, or show November." |
| Destructive | "Are you sure? Yes / No" | "Delete 'Q3 report'? 4 people lose access. Delete report / Keep" |
| Forbidden | "403" | "Only workspace admins see billing. Priya can give you access." |
| Offline | "Network error" | "Offline. 2 changes will send when you reconnect." |

## 10. Code
Tested in Chromium with Playwright, 2026-12-27. WCAG numbers: https://www.w3.org/TR/WCAG22/

### Delayed skeleton without flicker
Also drops stale responses when a newer load starts.

```js
const latest = new WeakMap();
// Skeleton only if the task outlasts `delay`; once shown it stays `minVisible` ms.
async function loadInto(region, task, { skeleton, render, fail, delay = 300, minVisible = 400 }) {
  const run = Symbol();
  latest.set(region, run);
  region.setAttribute('aria-busy', 'true');
  let shownAt = 0, value, error, failed = false;
  const timer = setTimeout(() => {
    if (latest.get(region) !== run) return;
    shownAt = performance.now();
    skeleton(region);
  }, delay);
  try { value = await task(); } catch (e) { failed = true; error = e; }
  clearTimeout(timer);
  if (shownAt) {
    const left = minVisible - (performance.now() - shownAt);
    if (left > 0) await new Promise((r) => setTimeout(r, left));
  }
  if (latest.get(region) !== run) return; // a newer load owns this region
  region.removeAttribute('aria-busy');
  failed ? fail(region, error) : render(region, value);
}
```
```js
loadInto(listEl, () => fetch('/api/items').then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }), {
  skeleton: (el) => { el.innerHTML = '<div class="skel" aria-hidden="true"></div>'.repeat(4); },
  render: (el, items) => renderItems(el, items),   // yours; handle the empty case here
  fail: (el) => renderError(el),                   // yours; include a retry button
});
```

### Optimistic update with rollback and undo toast
For reversible actions only, never money. `commit` goes out immediately, so closing the tab does not lose it.

```js
// host must already be in the DOM: <div id="toasts" role="status"></div>
function createToaster(host) {
  return function toast(message, { label, action, ms = 10000 } = {}) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.append(Object.assign(document.createElement('span'), { textContent: message }));
    let timer, hover = false, focus = false;
    const close = () => { clearTimeout(timer); el.remove(); };
    // Time limit restarts when the pointer and focus have both left (WCAG 2.2.1).
    const arm = () => { clearTimeout(timer); if (ms && !hover && !focus) timer = setTimeout(close, ms); };
    const button = (text, onClick) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
      b.addEventListener('click', onClick);
      el.append(b);
    };
    if (label) button(label, () => { close(); action(); });
    if (!ms) button('Dismiss', close); // persistent toasts need a way out
    el.addEventListener('pointerenter', () => { hover = true; arm(); });
    el.addEventListener('pointerleave', () => { hover = false; arm(); });
    el.addEventListener('focusin', () => { focus = true; arm(); });
    el.addEventListener('focusout', () => { focus = false; arm(); });
    host.append(el);
    arm();
    return close;
  };
}

// apply/revert change local state by id (not by array index); commit/undo talk to the server.
function optimistic(op) {
  const { apply, revert, commit, undo, toast, done, failed, undoFailed } = op;
  apply();
  let undone = false;
  const sent = Promise.resolve().then(commit).then(() => true, () => false);
  const dismiss = toast(done, {
    label: 'Undo',
    async action() {
      undone = true;
      revert();
      if (!(await sent)) return;          // never reached the server: nothing to reverse
      try { await undo(); }               // runs after commit, so they cannot race
      catch { apply(); toast(undoFailed, { ms: 0 }); }
    },
  });
  sent.then((ok) => {
    if (ok || undone) return;
    dismiss();
    revert();
    toast(failed, { label: 'Retry', action: () => optimistic(op), ms: 0 });
  });
}
```
```js
const toast = createToaster(document.querySelector('#toasts'));
optimistic({
  toast, done: 'Task deleted', failed: "Couldn't delete the task. It's back in the list.",
  undoFailed: "Couldn't undo. The task is still deleted.",
  apply: () => { store.remove(task.id); render(); },
  revert: () => { store.put(task); render(); },        // put() sorts by the task's own order key
  commit: () => api('DELETE', `/tasks/${task.id}`),     // api() must reject on non-2xx
  undo: () => api('POST', `/tasks/${task.id}/restore`),
});
```
After removing a row or using Undo, move focus to the neighbouring or restored row; do not let it fall to `body`.

### Accessible error summary
```js
// errors: [{ id: 'email' | null, message }] from client checks or the server. Use <form novalidate>.
function showErrors(form, errors) {
  form.querySelector('[data-error-summary]')?.remove();
  form.querySelectorAll('[data-error-for]').forEach((n) => n.remove());
  form.querySelectorAll('[aria-invalid]').forEach((field) => {
    field.removeAttribute('aria-invalid');
    const rest = (field.getAttribute('aria-describedby') || '')
      .split(' ').filter((t) => t && t !== `${field.id}-error`).join(' ');
    rest ? field.setAttribute('aria-describedby', rest) : field.removeAttribute('aria-describedby');
  });
  if (!errors.length) return;

  const make = (tag, props = {}) => Object.assign(document.createElement(tag), props);
  const box = make('div', { tabIndex: -1, className: 'error-summary' });
  box.dataset.errorSummary = '';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-labelledby', `${form.id}-error-title`);
  const title = make('h2', {
    id: `${form.id}-error-title`,
    textContent: errors.length === 1 ? 'There is 1 problem' : `There are ${errors.length} problems`,
  });
  const list = make('ul');
  for (const { id, message } of errors) {
    const field = id && form.querySelector(`#${CSS.escape(id)}`);
    const item = make('li');
    if (!field) { item.textContent = message; list.append(item); continue; }
    const link = make('a', { href: `#${id}`, textContent: message });
    link.addEventListener('click', (e) => {
      e.preventDefault();
      field.focus();
      (field.labels?.[0] || field).scrollIntoView({ block: 'start' });
    });
    item.append(link);
    list.append(item);
    const note = make('p', { id: `${id}-error`, textContent: `Error: ${message}`, className: 'field-error' });
    note.dataset.errorFor = id;
    field.before(note);
    field.setAttribute('aria-invalid', 'true');
    const ids = (field.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
    field.setAttribute('aria-describedby', [...ids, note.id].join(' '));
  }
  box.append(title, list);
  form.prepend(box);
  box.focus();
}
```
```js
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  let errors = validate(form);                 // yours: returns [{ id, message }]
  if (!errors.length) errors = await save(form).catch(() => [{ id: null, message: "Couldn't reach the server. Nothing was saved. Try again." }]);
  showErrors(form, errors);
});
```
Fields need an `id` and a `<label>`; the form needs an `id`. For radio groups pass the first radio's id and place the message in the fieldset.
