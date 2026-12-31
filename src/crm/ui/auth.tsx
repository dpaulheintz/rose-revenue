"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { login, sendReset, setPassword } from "../lib/auth-actions";
import { Field } from "./parts";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, busy] = useActionState(login, undefined);
  const [email, setEmail] = useState("");
  return (
    <form className="c-form" action={action}>
      <h1 className="c-h1">Rose Revenue CRM</h1>
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email"><input className="c-input" type="email" name="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Field label="Password"><input className="c-input" type="password" name="password" autoComplete="current-password" required /></Field>
      {state?.error ? <p className="c-error" role="alert">{state.error}</p> : null}
      <button className="c-btn" data-main disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      <Link className="c-link" href="/crm/forgot-password">Forgot your password?</Link>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, busy] = useActionState(sendReset, undefined);
  return (
    <form className="c-form" action={action}>
      <h1 className="c-h1">Reset your password</h1>
      {state?.sent ? (
        <p className="c-ok" role="status">If that address has an account, a link is on its way. It works for an hour. Check spam if you don&rsquo;t see it.</p>
      ) : (
        <>
          <Field label="Email"><input className="c-input" type="email" name="email" autoComplete="username" required /></Field>
          {state?.error ? <p className="c-error" role="alert">{state.error}</p> : null}
          <button className="c-btn" data-main disabled={busy}>{busy ? "Sending…" : "Email me a link"}</button>
        </>
      )}
      <Link className="c-link" href="/crm/login">Back to sign in</Link>
    </form>
  );
}

export function NewPasswordForm({ token }: { token: string }) {
  const [state, action, busy] = useActionState(setPassword, undefined);
  if (state?.error === "expired") return <ExpiredLink />;
  return (
    <form className="c-form" action={action}>
      <h1 className="c-h1">Choose a new password</h1>
      <input type="hidden" name="token_hash" value={token} />
      <Field label="New password (at least 10 characters)"><input className="c-input" type="password" name="password" autoComplete="new-password" minLength={10} required /></Field>
      <Field label="Type it again"><input className="c-input" type="password" name="again" autoComplete="new-password" minLength={10} required /></Field>
      {state?.error ? <p className="c-error" role="alert">{state.error}</p> : null}
      <button className="c-btn" data-main disabled={busy}>{busy ? "Saving…" : "Save and sign in"}</button>
    </form>
  );
}

export function ExpiredLink() {
  return (
    <div className="c-form">
      <h1 className="c-h1">That link won&rsquo;t work</h1>
      <p>Reset links work once and last an hour. Send yourself a new one.</p>
      <Link className="c-btn" data-main href="/crm/forgot-password">Email me a new link</Link>
    </div>
  );
}
