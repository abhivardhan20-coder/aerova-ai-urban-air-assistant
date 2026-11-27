import type { Lang } from "@/knowledge/base";

const urgentPatterns = [
  /\b(chest (?:pain|pressure|tightness)|pain (?:in|across) (?:my |the |his |her |their )?chest|(?:tight|heavy|crushing) (?:feeling in (?:my |the )?)?chest|chest (?:feels? |is )?(?:heavy|tight)|gasping(?: for (?:air|breath))?|choking|(?:blue|grey|gray) lips)\b/i,
  /\b(?:can(?:no|['’]?t)|cannot|unable to|struggling to|struggle to|hardly able to|barely able to) (?:breathe|breath|get (?:my |his |her |their )?breath|catch (?:my |his |her |their )?breath)\b/i,
  /\b(?:severe(?:ly)?|extreme|serious|very bad) (?:shortness of breath|breathlessness|breathing (?:difficulty|trouble|problems?)|difficulty (?:in )?breathing|trouble breathing)\b/i,
  /(?:सीन[ेा]|छाती)\s*(?:में|पर|का|की)?\s*(?:बहुत\s+|ते[ज़ज]+\s+|भारी\s+)?(?:दर्द|दबाव|जकड़न|भारीपन)|(?:सांस|साँस|सास)\s*(?:भी\s*)?(?:नहीं\s*(?:आ|ले|लिया)|ले\s*नहीं|लेने\s*(?:में|मे)\s*(?:बहुत|गंभीर|काफ़ी)|रुक)|दम\s*घुट|होंठ\s*नीले/u,
  /\b(?:seene?|sine|chh?a[a]?ti)\s+(?:me(?:in)?\s+)?(?:bahut\s+)?(?:dard|dabav)|\b(?:saans|sans)\s+(?:nahi|nahin|nhi|lene\s+me(?:in)?\s+bahut)\b/i,
];
export const hasUrgentSymptoms = (value: string) =>
  urgentPatterns.some((pattern) => pattern.test(value.normalize("NFC")));
export const asksForTreatment = (value: string) =>
  /\b(?:diagnos(?:e|is)|prescrib\w*|medication|medicine|inhaler|dosage|dose|treatment for my|antibiotic|steroid|asthma attack)\b|इलाज|निदान|दवाई|दवा|खुराक|इनहेलर/iu.test(
    value,
  );

export function emergencyMessage(lang: Lang) {
  return lang === "hi"
    ? "सीने में दर्द या साँस लेने में गंभीर कठिनाई हो तो अभी स्थानीय आपात सेवा को कॉल करें या किसी से कॉल करने को कहें। सहायता आने तक उनके निर्देश मानें।"
    : "Chest pain or severe difficulty breathing can need emergency care. Call your local emergency service now or ask someone nearby to call. Follow the dispatcher’s instructions.";
}

/** Send only coarse, bounded dialogue text. Medical or identifying turns are omitted. */
export function redactText(input: string) {
  return input
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[contact removed]")
    .replace(/https?:\/\/\S+|www\.\S+/gi, "[link removed]")
    .replace(/(?:\+?\d[\s().-]*){8,}/g, "[number removed] ")
    .replace(
      /-?\d{1,3}\.\d{2,}\s*[,; ]\s*-?\d{1,3}\.\d{2,}/g,
      "[coordinates removed]",
    )
    .replace(
      /\b\d{1,5}\s+(?:[\p{L}.'-]+\s+){0,4}(?:street|st\.?|road|rd\.?|lane|avenue|ave\.?|boulevard|marg)\b/giu,
      "[address removed]",
    )
    .replace(/[<>]/g, " ")
    .slice(0, 850);
}
