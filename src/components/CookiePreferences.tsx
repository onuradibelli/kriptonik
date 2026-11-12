"use client";
export default function CookiePreferences(){return <button className="underline text-sm px-2 py-2" onClick={()=>window.dispatchEvent(new Event('kriptonik-consent-open'))}>Çerez tercihleri</button>}
