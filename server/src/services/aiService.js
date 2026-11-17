/**
 * Transparent AI adapter.
 * Replace this demo implementation with a real LLM / vision provider call.
 * Keep provider credentials on the server and validate all model output.
 */
export async function analyzeComplaint({title,description,category}){
 const text=`${title} ${description}`.toLowerCase();
 const urgency=/danger|injury|accident|flood|exposed wire|collapse/.test(text);
 return {
  provider:'demo-rule-based',
  isDemo:true,
  suggestedCategory:category,
  suggestedPriority:urgency?'High':'Medium',
  suggestedDepartment:category==='Road damage'?'Road Maintenance':category==='Sanitation'?'Sanitation':'Municipal Services',
  summary:'Demonstration analysis only. A human reviewer must verify this report.',
  confidence:null,
  warning:'This is not a verified assessment or emergency dispatch decision.'
 };
}
