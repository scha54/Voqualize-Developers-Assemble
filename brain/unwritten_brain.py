"""
Unwritten – Voqalize Voice Brain (official voqalize-agent-sdk==0.18.0)

Built following Voqalize's voice-brain rules (https://docs.voqalize.com/rules.md):
- Fixed greeting over `session.init` (no model call)
- Short, ear-friendly sentences ending with punctuation
- Speaks with every UI action (never silent)
- Small, repeatable actions (`navigate_step`, `spotlight_field`, `set_field`, `fill_fields`, `open_review`)
- Identity/locale read strictly from `session.init` (set by `/api/voice/start`)
- Never claims to submit applications to real government authorities
- Ends the call only after the user says goodbye

Runs cleanly on zero LLM keys (deterministic multilingual EN/HI/BN workflow) so
it can be tested immediately in Voqalize Playground and in the Next.js app.
"""

from __future__ import annotations

import asyncio
import json
import os
import re
from typing import Any

from voqalize.sdk import Action, Brain, Session, SpeechChunk, SpeechEnd, SpeechStart, serve
from voqalize.sdk.wire import Config, RedialConfig

SESSION_STORE_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".sessions.json")

GREETINGS: dict[str, str] = {
    "en": (
        "Hi, I am Rohan, your guide on Unwritten. Tell me what you need in plain language, "
        "like applying for a residence certificate, and I will walk you through every field."
    ),
    "hi": (
        "नमस्ते, मैं रोहन हूँ, Unwritten पर आपका सहायक। आप सरल भाषा में बताएं कि आपको क्या चाहिए, "
        "जैसे निवास प्रमाणपत्र, और मैं हर कदम समझाऊँगा।"
    ),
    "bn": (
        "নমস্কার, আমি রোহান, Unwritten-এ আপনার সহায়ক। সহজ ভাষায় বলুন আপনার কী দরকার, "
        "যেমন আবাসিক শংসাপত্র, আমি প্রতিটি ধাপে সাহায্য করব।"
    ),
}

DEMO_PROFILE: dict[str, str] = {
    "fullName": "Ananya Das",
    "guardianName": "Subrata Das",
    "dateOfBirth": "2002-08-14",
    "gender": "female",
    "mobile": "9830145672",
    "email": "ananya.das.demo@example.com",
    "aadhaarLast4": "4821",
    "streetAddress": "14B, Rashbehari Avenue, Ballygunge",
    "district": "Kolkata",
    "tehsil": "Alipore / Ward 68",
    "state": "West Bengal",
    "pinCode": "700019",
    "yearsAtAddress": "7",
    "addressType": "rented",
    "purpose": "scholarship",
}

FIELD_ORDER: list[tuple[str, int, str]] = [
    ("fullName", 0, "What is your full legal name as printed on your ID proof?"),
    ("guardianName", 0, "What is your father's, mother's, or guardian's full name?"),
    ("dateOfBirth", 0, "What is your date of birth?"),
    ("mobile", 0, "What ten-digit mobile number should we record for updates?"),
    ("aadhaarLast4", 0, "For safety, tell me only the last four digits of your Aadhaar card."),
    ("streetAddress", 1, "What is your house number, street, and locality?"),
    ("district", 1, "Which district do you live in?"),
    ("tehsil", 1, "What is your Tehsil, Block, or Municipal Ward?"),
    ("state", 1, "Which state are you applying in?"),
    ("pinCode", 1, "What is your six-digit PIN code?"),
    ("yearsAtAddress", 1, "How many continuous years have you lived at this address?"),
    ("purpose", 1, "Why do you need the residence certificate, such as education, scholarship, or a job?"),
]


class SpotlightField(Action, name="spotlight_field"):
    field: str
    message: str = ""


class SetField(Action, name="set_field"):
    field: str
    value: str


class FillFields(Action, name="fill_fields"):
    patch: dict[str, str]


class NavigateStep(Action, name="navigate_step"):
    step: int


class OpenReview(Action, name="open_review"):
    pass


def _detect_locale(text: str, default: str) -> str:
    if re.search(r"[\u0980-\u09FF]", text):
        return "bn"
    if re.search(r"[\u0900-\u097F]", text):
        return "hi"
    return default if default in ("en", "hi", "bn") else "en"


def _extract_fields(text: str) -> dict[str, str]:
    patch: dict[str, str] = {}
    lower = text.lower()

    m_name = re.search(r"(?:my name is|i am|full name is|name[:\s]+)\s*([A-Za-z][A-Za-z\s.]{2,40})", text, re.I)
    if m_name:
        patch["fullName"] = re.split(r"\b(and|mobile|phone|pin|district|state|living|for)\b", m_name.group(1), flags=re.I)[0].strip(" ,.")

    m_guard = re.search(r"(?:father(?:'s)? name is|mother(?:'s)? name is|guardian(?:'s)? name is|s/o|d/o)\s*[:\-]?\s*([A-Za-z][A-Za-z\s.]{2,40})", text, re.I)
    if m_guard:
        patch["guardianName"] = m_guard.group(1).strip(" ,.")

    m_mobile = re.search(r"(?:\+91[\s\-]?)?\b([6-9]\d{9})\b", text)
    if m_mobile:
        patch["mobile"] = m_mobile.group(1)

    m_pin = re.search(r"(?:pin(?:\s*code)?|postal)\s*(?:is|:)?\s*([1-9]\d{5})\b", text, re.I)
    if m_pin:
        patch["pinCode"] = m_pin.group(1)

    m_uid = re.search(r"(?:last\s*(?:4|four)\s*(?:digits)?|aadhaar|uid)\s*(?:is|are|:)?\s*(\d{4})\b", text, re.I)
    if m_uid:
        patch["aadhaarLast4"] = m_uid.group(1)

    m_dist = re.search(r"district\s*(?:is|:)?\s*([A-Za-z][A-Za-z\s]{1,28})", text, re.I)
    if m_dist:
        patch["district"] = re.split(r"\b(and|state|pin|mobile)\b", m_dist.group(1), flags=re.I)[0].strip(" ,.")

    m_state = re.search(r"\bstate\s*(?:is|:)?\s*([A-Za-z][A-Za-z\s]{1,28})", text, re.I)
    if m_state:
        patch["state"] = re.split(r"\b(and|pin|mobile|rented|owned|for)\b", m_state.group(1), flags=re.I)[0].strip(" ,.")

    m_years = re.search(r"\b(\d{1,2})\s*(?:years?|yrs?|साल|বছর)\b", text, re.I)
    if m_years:
        patch["yearsAtAddress"] = m_years.group(1)

    if re.search(r"\b(rented|rent|tenant|leased|किराया|किराए|ভাড়া)\b", lower):
        patch["addressType"] = "rented"
    elif re.search(r"\b(owned|own house|अपना|নিজস্ব)\b", lower):
        patch["addressType"] = "owned"

    if re.search(r"\b(scholarship|छात्रवृत्ति|বৃত্তি)\b", lower):
        patch["purpose"] = "scholarship"
    elif re.search(r"\b(college|admission|education|study|पढ़ाई|ভর্তি)\b", lower):
        patch["purpose"] = "education"
    elif re.search(r"\b(job|employment|नौकरी|চাকরি)\b", lower):
        patch["purpose"] = "employment"

    if re.search(r"\b(female|woman|girl|महिला|মহিলা)\b", lower):
        patch["gender"] = "female"
    elif re.search(r"\b(male|man|boy|पुरुष|পুরুষ)\b", lower):
        patch["gender"] = "male"

    return patch


class UnwrittenBrain(Brain):
    """Self-hosted Voqalize voice brain for Unwritten's Residence Certificate simulator."""

    def __init__(self) -> None:
        super().__init__()
        self._collected: dict[str, dict[str, str]] = self._load_sessions()

    def _load_sessions(self) -> dict[str, dict[str, str]]:
        if not os.path.exists(SESSION_STORE_PATH):
            return {}
        try:
            with open(SESSION_STORE_PATH, encoding="utf-8") as f:
                data = json.load(f)
            return data if isinstance(data, dict) else {}
        except Exception:
            return {}

    def _save_sessions(self) -> None:
        try:
            tmp = f"{SESSION_STORE_PATH}.tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(self._collected, f, ensure_ascii=False, indent=2)
            os.replace(tmp, SESSION_STORE_PATH)
        except Exception:
            pass

    def _state(self, session: Session) -> dict[str, str]:
        return self._collected.setdefault(str(session.id), {})

    async def on_session_start(self, session: Session) -> None:
        # Turn on Voqalize redial so brief network/DNS blips or brain restarts
        # do not immediately kill a live session with brain_disconnected.
        if session.can_redial:
            await session.configure(Config(redial=RedialConfig(enabled=True)))
        # Reload latest state in case this is a redial onto a fresh instance.
        latest = self._load_sessions()
        if str(session.id) in latest:
            self._collected[str(session.id)] = latest[str(session.id)]

    async def greet(self, session: Session) -> str:
        locale = str((session.init or {}).get("locale", "en")).lower()[:2]
        return GREETINGS.get(locale, GREETINGS["en"])

    async def on_user_message(self, session: Session, msg: Any):
        init_locale = str((session.init or {}).get("locale", "en")).lower()[:2]
        text = (getattr(msg, "text", "") or "").strip()
        lower = text.lower()
        locale = _detect_locale(text, init_locale)
        state = self._state(session)
        should_end = False

        if re.search(r"\b(bye|goodbye|end call|hang up|thank you bye)\b", lower) or "अलविदा" in text or "বিদায়" in text:
            reply = (
                "आपके समय के लिए धन्यवाद। आपका अभ्यास सुरक्षित है। नमस्ते।"
                if locale == "hi"
                else "আপনার সময়ের জন্য ধন্যবাদ। নমস্কার।"
                if locale == "bn"
                else "Thank you for using Unwritten. Your simulated progress is saved. Goodbye."
            )
            should_end = True

        elif re.search(r"\b(demo profile|fill demo|sample data|use demo)\b", lower) or "डेमो" in text or "ডেমো" in text:
            state.update(DEMO_PROFILE)
            self._save_sessions()
            session.dispatch(FillFields(patch=DEMO_PROFILE))
            session.dispatch(NavigateStep(step=2))
            reply = (
                "मैंने अनन्या दास का डेमो प्रोफ़ाइल भर दिया है। अब आप दस्तावेज़ चरण में सही और पिनकोड-अंतर वाले नमूना बिल की जांच कर सकते हैं।"
                if locale == "hi"
                else "আমি অনন্যা দাসের ডেমো তথ্য বসিয়ে দিয়েছি। এবার নথিপত্র ধাপে গিয়ে নমুনা বিল যাচাই করুন।"
                if locale == "bn"
                else "I have filled the sample demo profile for Ananya Das. Next, I opened Supporting Documents so you can test OCR and mismatch warnings."
            )

        elif re.search(r"\b(residence|domicile|resident)\b", lower) or "निवास" in text or "আবাসিক" in text:
            session.dispatch(NavigateStep(step=0))
            session.dispatch(
                SpotlightField(
                    field="fullName",
                    message="Write your exact legal name as printed on your ID proof.",
                )
            )
            reply = (
                "मैंने सिम्युलेटेड निवास प्रमाणपत्र फ़ॉर्म खोल दिया है। यह सुरक्षित डेमो है और किसी सरकारी पोर्टल पर कुछ नहीं भेजा जाता। आपका पूरा कानूनी नाम क्या है?"
                if locale == "hi"
                else "আমি সিমুলেটেড আবাসিক শংসাপত্র ফর্ম খুলে দিয়েছি। এটি একটি নিরাপদ ডেমো। প্রথমে বলুন, আপনার সম্পূর্ণ আইনি নাম কী?"
                if locale == "bn"
                else "I have opened the simulated Residence Certificate form. This is a safe demo, so nothing is sent to any government office. First, what is your full legal name?"
            )

        elif "tehsil" in lower or "taluka" in lower or "तहसील" in text or "তহসিল" in text:
            session.dispatch(NavigateStep(step=1))
            session.dispatch(
                SpotlightField(
                    field="tehsil",
                    message="A smaller local zone inside your district, also called Taluka, Block, or Ward.",
                )
            )
            reply = (
                "तहसील आपके ज़िले के अंदर का स्थानीय क्षेत्र होता है। कुछ राज्यों में इसे तालुका, ब्लॉक या वार्ड कहते हैं। मैंने यह खाना हाइलाइट कर दिया है।"
                if locale == "hi"
                else "তহসিল হলো জেলার ভেতরের স্থানীয় এলাকা। রাজ্যভেদে একে তালুকা, ব্লক বা ওয়ার্ড বলে। আমি ঘরটি হাইলাইট করে দিয়েছি।"
                if locale == "bn"
                else "A Tehsil is the smaller local area inside your district. Depending on your state, it is also called a Taluka, Block, or Municipal Ward. I have highlighted it on your form."
            )

        elif re.search(r"\b(document|upload|ocr|scan)\b", lower) or "दस्तावेज़" in text or "নথি" in text:
            session.dispatch(NavigateStep(step=2))
            reply = (
                "मैंने सहायक दस्तावेज़ अनुभाग खोल दिया है। अपनी छवि अपलोड करें या नमूना दस्तावेज़ पर क्लिक करके OCR जांच देखें।"
                if locale == "hi"
                else "আমি নথিপত্র বিভাগটি খুলে দিয়েছি। ছবি আপলোড করুন অথবা নমুনা নথি পরীক্ষা করুন।"
                if locale == "bn"
                else "I have opened Supporting Documents. Upload an image or tap a sample document to run OCR extraction and mismatch checks."
            )

        elif re.search(r"\b(review|summary|submit|confirm)\b", lower) or "समीक्षा" in text or "পর্যালোচনা" in text:
            session.dispatch(OpenReview())
            reply = (
                "मैंने समीक्षा पृष्ठ खोल दिया है। पुष्टि करने से पहले सभी जानकारियाँ ध्यान से जांच लें।"
                if locale == "hi"
                else "আমি পর্যালোচনা ধাপটি খুলেছি। নিশ্চিত করার আগে সব তথ্য দেখে নিন।"
                if locale == "bn"
                else "I have opened the Review screen. Check each section and tick the simulation declarations before confirming."
            )

        else:
            patch = _extract_fields(text)
            if patch:
                state.update(patch)
                self._save_sessions()
                session.dispatch(FillFields(patch=patch))
                next_item = next(((k, s, q) for k, s, q in FIELD_ORDER if k not in state), None)
                if next_item:
                    next_field, next_step, next_q = next_item
                    session.dispatch(NavigateStep(step=next_step))
                    session.dispatch(SpotlightField(field=next_field, message=next_q))
                    joined = ", ".join(patch.keys())
                    reply = f"Got it, I updated {joined} in your form. Next question: {next_q}"
                else:
                    session.dispatch(NavigateStep(step=2))
                    reply = "Great, every required field is filled. I opened Supporting Documents so you can run OCR verification."
            else:
                reply = (
                    "मैं सुन रहा हूँ। आप निवास प्रमाणपत्र शुरू करने, तहसील का अर्थ पूछने, दस्तावेज़ खोलने या अपना नाम और पता बताने के लिए बोल सकते हैं।"
                    if locale == "hi"
                    else "আমি শুনছি। আবাসিক শংসাপত্র শুরু করতে, তহসিলের অর্থ জানতে, অথবা আপনার নাম ও ঠিকানা বলতে পারেন।"
                    if locale == "bn"
                    else "I am listening. You can ask to apply for a residence certificate, ask what Tehsil means, open documents, or tell me your name and address."
                )

        yield SpeechStart()
        yield SpeechChunk(reply)
        yield SpeechEnd()

        if should_end:
            session.end()


def _load_local_env() -> None:
    env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
    if not os.path.exists(env_path):
        return
    with open(env_path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip())


async def main() -> None:
    try:
        import truststore
        truststore.inject_into_ssl()
    except ImportError:
        pass
    _load_local_env()
    cortex_url = os.environ.get("VOQALIZE_CORTEX_URL")
    api_key = os.environ.get("VOQALIZE_AGENT_SECRET") or os.environ.get("VOQALIZE_SECRET_KEY")
    if not cortex_url or not api_key:
        raise SystemExit(
            "Set VOQALIZE_CORTEX_URL and VOQALIZE_AGENT_SECRET (from create_agent_credentials)."
        )

    await serve(
        UnwrittenBrain,
        version="0.1.0",
        cortex_url=cortex_url,
        api_key=api_key,
    )


if __name__ == "__main__":
    asyncio.run(main())
