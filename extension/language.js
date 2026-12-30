// Phrase matches are reading prompts. Never use these as factual verdicts.
const languageClues = (() => {
  const rules = [
    ['Fear appeal', /\b(?:your (?:family|children|future|life) (?:is|are) (?:at risk|in danger)|before it[’']s too late|you (?:could|will) lose everything|no one is safe)\b/i,
      'A vivid threat can make danger feel more likely. How often does it happen, and to whom?'],
    ['Uncertainty', /\b(?:nobody (?:really )?knows|anything could happen|we may never know|no one can say for sure)\b/i,
      'Uncertainty can be real. Which details are unknown, and what has already been established?'],
    ['Doubt about sources', /\b(?:they don[’']t want you to know|what (?:they|the media) (?:won[’']t|will not) tell you|you can[’']t trust (?:anyone|the media)|just asking questions)\b/i,
      'A hint of concealment can invite suspicion. What independently checkable evidence supports it?'],
    ['Time pressure', /\b(?:act now|last chance|don[’']t wait|time is running out|limited time only|share (?:this )?before (?:it[’']s|they) (?:gone|deleted|delete it))\b/i,
      'Urgency can shorten deliberation. Is there a verifiable deadline or a genuine emergency?'],
    ['Social proof', /\b(?:everyone knows|everybody agrees|millions (?:of people )?can[’']t be wrong|all real (?:americans|patriots))\b/i,
      'Popularity can feel like evidence. What supports the claim apart from agreement?'],
    ['Forced choice', /\b(?:with us or against us|the only (?:possible )?(?:choice|solution|option)|there is no alternative)\b/i,
      'Framing can exclude other options. Which alternatives deserve consideration?'],
    ['Scarcity', /\bonly \d+ (?:seats |spots |items )?(?:left|remaining)\b/i,
      'Limited supply can trigger fear of missing out. Can the availability claim be checked?']
  ];
  return text => rules.flatMap(([label,re,question])=>{
    const match=re.exec(text);
    return match ? [{label,quote:match[0],question}] : [];
  });
})();
