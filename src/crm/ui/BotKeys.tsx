"use client";

import { useState, useTransition } from "react";
import { makeKey, switchOffKey } from "../lib/bot-actions";
import { useSave } from "./parts";

const LIVE = "https://rose-revenue.com/api/agent";
const message = (key: string) => `You can now read and update my Rose Revenue CRM yourself.

Your key: ${key}
Save it as a secret. Never repeat it in a chat, an email or a file.

1. Read the instructions: ${LIVE}/docs
2. Send this header with every request: Authorization: Bearer <your key>
3. Test it: GET ${LIVE}/me. It should answer "Grok Bot".
4. Then GET ${LIVE}/today and tell me the three things most worth doing.

From now on, log every call, email, meeting and note there, and check a company in the CRM before you draft anything to them.`;

export function NewKey({ first }: { first: boolean }) {
  const [key, setKey] = useState(""), [error, setError] = useState(""), [copied, setCopied] = useState(false);
  const [busy, start] = useTransition();
  const make = () => start(async () => {
    setError("");
    try {
      const r = await makeKey();
      if (r.key) { setKey(r.key); setCopied(false); } else setError(r.error ?? "The key didn't save. Try again.");
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    }
  });
  const copy = () => navigator.clipboard.writeText(message(key)).then(() => setCopied(true), () => setError("Your browser blocked copying. Select the message and copy it."));
  return (
    <div className="c-form">
      {key ? (
        <>
          <p>Send this to Grok Bot in a private chat. <b>The key is shown only once</b>, so copy it before you leave this page.</p>
          <textarea className="c-area" rows={13} readOnly value={message(key)} aria-label="Message for Grok Bot" onFocus={(e) => e.target.select()} />
          <div className="c-act"><button type="button" className="c-btn" data-main onClick={copy}>{copied ? "Copied" : "Copy message"}</button></div>
        </>
      ) : (
        <>
          <p>This makes a key and a ready-to-send message with everything Grok Bot needs.</p>
          <div className="c-act"><button type="button" className="c-btn" data-main disabled={busy} onClick={make}>{busy ? "Making it…" : first ? "Connect Grok Bot" : "Make another key"}</button></div>
        </>
      )}
      {error ? <p className="c-error" role="alert">{error}</p> : null}
    </div>
  );
}

export function SwitchOff({ id }: { id: string }) {
  const [sure, setSure] = useState(false);
  const { busy, run, error } = useSave();
  return (
    <>
      <button type="button" className="c-btn" data-plain data-danger disabled={busy} onClick={() => (sure ? run(() => switchOffKey(id)) : setSure(true))}>
        {busy ? "Switching off…" : sure ? "Yes, switch it off" : "Switch off"}
      </button>
      {error ? <span role="alert" className="c-late">{error}</span> : null}
    </>
  );
}
