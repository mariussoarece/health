import { vitalValue } from './schema';
import type { StoolGap } from './stool';
import type { Day } from './types';

/**
 * Values and signs that should not wait for a traditional reading. The texts name no
 * disease and guess no cause: they say what was logged and whom to contact.
 */
export type Flag = { urgent: boolean; title: string; text: string };

export function readFlags(day: Day, gap?: StoolGap): Flag[] {
  const flags: Flag[] = [];
  const now = (title: string, text: string) => flags.push({ urgent: true, title, text });
  const soon = (title: string, text: string) => flags.push({ urgent: false, title, text });
  const v = (id: Parameters<typeof vitalValue>[1]) => vitalValue(day, id);

  const sys = v('systolic') ?? 0, dia = v('diastolic') ?? 0;
  if (sys > 180 || dia > 120)
    now('Very high blood pressure', 'Wait a minute and measure again. If it is still this high, contact a doctor today. Call emergency services now if you also have chest or back pain, shortness of breath, numbness, weakness, a change in vision or trouble speaking.');
  else if (sys >= 140 || dia >= 90)
    soon('Blood pressure well above the usual range', 'One reading says little. Measure again on other days and show the numbers to a doctor soon.');
  else if (sys >= 130 || dia >= 80)
    soon('Blood pressure above the usual range', 'Measure on several calm mornings. If it stays here, show the numbers to a doctor.');

  const ox = v('oxygen');
  if (ox !== undefined && ox < 90) now('Low oxygen', 'Check the sensor and measure again. If it stays below 90%, or you feel short of breath, get medical help now.');
  else if (ox !== undefined && ox < 95) soon('Oxygen below the usual range', 'Warm your hand, sit still and measure again. If it keeps reading below 95%, ask a doctor. At high altitude lower values can be usual.');

  const glu = v('glucose');
  if (glu !== undefined && glu < 54) now('Very low glucose', 'Take something sugary such as juice now and measure again in 15 minutes. Call emergency services if you are confused, drowsy or cannot swallow safely. Contact a doctor today.');
  else if (glu !== undefined && glu < 70) now('Low glucose', 'Take something sugary such as juice now and measure again in 15 minutes. Tell your doctor, above all if you take medicine that lowers glucose.');
  else if (glu !== undefined && glu >= 250) now('Very high glucose', 'Contact a doctor today. Call emergency services if you are also vomiting, very thirsty, breathing fast or confused.');
  else if (glu !== undefined && glu >= 126) soon('Fasting glucose well above the usual range', 'One reading at home is not enough to know what it means. Show it to a doctor soon and ask for a lab test.');
  else if (glu !== undefined && glu >= 100) soon('Fasting glucose above the usual range', 'If you see it more than once, ask a doctor for a lab test.');

  const temp = v('temperature');
  if (temp !== undefined && temp >= 39.4) now('Very high temperature', 'Contact a doctor today. Get urgent help with a stiff neck, confusion, trouble breathing, a severe headache or a new rash.');
  else if (temp !== undefined && temp >= 38) soon('Temperature above the usual range', 'Rest and drink. See a doctor if it lasts more than three days or you feel much worse.');
  else if (temp !== undefined && temp < 35) now('Very low temperature', 'Measure again. If it is really below 35 °C, warm up and get medical help now.');

  const hr = v('heartRate'), br = v('breathing');
  if (hr !== undefined && hr > 120) now('Fast resting heart rate', 'Rest and measure again. If it stays above 120, contact a doctor today. Call emergency services with chest pain, fainting or shortness of breath.');
  else if (hr !== undefined && hr < 40) now('Very slow heart rate', 'Measure again. If it stays below 40 and is not normal for you, contact a doctor today; call emergency services if you feel faint or have chest pain.');
  if (br !== undefined && (br >= 25 || br < 8)) now('Unusual breathing rate', 'Count again while sitting quietly. If it is still like this, or breathing is hard work, get medical help now.');

  const urine = new Set(day.urine.map((u) => u.color)), stool = new Set(day.stool.map((s) => s.color));
  if (stool.has('black')) now('Black stool', 'Iron tablets and bismuth can cause it. If you take neither, contact a doctor today. Go to emergency care if you feel faint or vomit blood.');
  if (stool.has('red')) now('Red stool', 'Beetroot can cause it. If you did not eat any, contact a doctor today. Go to emergency care if it looks like a lot of blood or you feel faint.');
  if (stool.has('pale')) soon('Pale or clay-colored stool', 'If it happens again, or your eyes or skin look yellow, see a doctor promptly.');
  if (urine.has('red')) soon('Pink or red urine', 'Beetroot can cause it. See a doctor soon unless food clearly explains it.');
  if (urine.has('brown')) soon('Brown urine', 'Drink water. If it stays brown, see a doctor soon, and the same day if you also have yellow eyes or strong muscle pain.');
  if (day.choices.eyeWhites === 'yellowish' || day.choices.skin === 'yellowish')
    now('Yellow eyes or skin', 'Contact a doctor today.');

  if (day.choices.vision === 'double')
    now('Double vision', 'If it is new or came on suddenly, call emergency services now, above all with a severe headache, weakness, numbness, a drooping face or trouble speaking. Otherwise contact a doctor today.');
  if (day.choices.vision === 'blurry')
    soon('Blurry vision', 'If it came on suddenly, or comes with eye pain, a severe headache, weakness or trouble speaking, call emergency services now. If it keeps coming back, have your eyes checked by a doctor.');

  if (gap?.level === 3) soon('Constipation', 'More than three days without a stool. Water, fiber and walking often help. Get medical help now if you also have strong belly pain, vomiting, a swollen belly or cannot pass gas. See a doctor if it keeps coming back.');

  const lump = Object.values(day.abdomen).includes('lump'), belly = Object.values(day.abdomen).includes('painful') || day.pain.abdomen >= 4;
  if (lump) soon('A lump in the abdomen', 'Have a doctor examine it. Go today if it hurts, is hard or cannot be pushed back.');
  if (belly) soon('Abdominal pain', 'Get emergency care if it is severe, came on suddenly, or comes with fever, vomiting, a rigid belly or blood.');
  if (day.pain.chest) now('Chest pain', 'If it is new, feels like pressure or tightness, spreads to the arm, jaw or back, or comes with sweating or shortness of breath, call emergency services now. Otherwise ask a doctor about it.');
  if (day.pain.head >= 8) now('Severe headache', 'Get emergency care if it came on suddenly, is the worst you have had, or comes with fever, a stiff neck, weakness or trouble speaking.');

  if (day.scales.happiness <= 2 || (day.scales.happiness <= 3 && day.scales.stress >= 8))
    soon('A hard day', 'You logged very low happiness. Tell someone you trust how today was. If it goes on for two weeks, talk to a doctor. If you ever feel unsafe, call emergency services or a crisis line right away.');

  return flags.sort((a, b) => Number(b.urgent) - Number(a.urgent));
}
