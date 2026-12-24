export interface SampleLesson {
  id: string;
  label: string;
  language: string;
  subject: string;
  title: string;
  text: string;
}

export const SAMPLE_LESSONS: SampleLesson[] = [
  {
    id: 'en-photosynthesis',
    label: 'Biology (English)',
    language: 'English',
    subject: 'Biology',
    title: 'Photosynthesis & Cellular Energy',
    text: `Photosynthesis is the biological process by which green plants, algae, and certain bacteria convert light energy into chemical energy stored in glucose. It takes place inside specialized organelles called chloroplasts, which contain the green pigment chlorophyll.

Overall Chemical Equation:
6 CO2 + 6 H2O + Light Energy → C6H12O6 + 6 O2

Photosynthesis occurs in two main stages:
1. Light-Dependent Reactions (Thylakoid Membranes):
Chlorophyll absorbs sunlight, exciting electrons and driving the splitting of water molecules (photolysis). Water splitting releases oxygen gas (O2) as a byproduct and produces two key energy-carrying molecules: ATP (adenosine triphosphate) and NADPH.

2. Light-Independent Reactions / Calvin Cycle (Stroma):
Using the ATP and NADPH generated in the first stage, the enzyme RuBisCO fixes carbon dioxide (CO2) from the atmosphere into organic molecules through carbon fixation. Through a series of enzyme-catalyzed steps, cells synthesize three-carbon sugars (G3P), which are later combined to form glucose (C6H12O6).

Key Environmental Factors Affecting the Rate of Photosynthesis:
- Light intensity: Increasing light accelerates photosynthesis up to a saturation point.
- Carbon dioxide concentration: Higher CO2 boosts the Calvin cycle until another factor becomes limiting.
- Temperature: Because photosynthesis relies on enzymes, extreme heat denatures proteins and slows the reaction, while cold temperatures lower molecular collision rates.

Important Historical Milestone:
In 1779, Jan Ingenhousz demonstrated that light is essential for plants to purify air and produce oxygen. In 1954, Melvin Calvin and his team mapped the biochemical pathway of carbon fixation, earning the Nobel Prize in Chemistry in 1961.

Difference from Cellular Respiration:
While photosynthesis captures light energy to synthesize glucose and releases oxygen, cellular respiration breaks down glucose in the presence of oxygen inside mitochondria to produce ATP for cellular work, releasing carbon dioxide and water.`,
  },
  {
    id: 'fr-revolution-industrielle',
    label: 'Histoire (Français)',
    language: 'French',
    subject: 'History',
    title: 'La Révolution industrielle en Europe',
    text: `La Révolution industrielle désigne la transformation profonde de l’économie, de la technologie et de la société qui débute en Grande-Bretagne vers 1760 avant de s’étendre à l’Europe continentale et aux États-Unis au XIXe siècle. Elle marque le passage d’une société principalement agraire et artisanale à une société industrielle et urbaine.

1. Les innovations techniques majeures :
- En 1769, James Watt perfectionne la machine à vapeur, rendant son utilisation beaucoup plus efficace pour les mines, les usines et les transports.
- Dans l’industrie textile, la « Spinning Jenny » (1764) mécanise le filage du coton et multiplie la productivité.
- Au début du XIXe siècle, l’essor de la métallurgie repose sur l’utilisation du coke (charbon purifié) pour produire de la fonte et de l’acier en grande quantité.
- L’invention de la locomotive à vapeur par George Stephenson (ouverture de la ligne Liverpool–Manchester en 1830) révolutionne les échanges commerciaux.

2. Les transformations économiques et sociales :
Le système d’usine (factory system) remplace progressivement le travail à domicile. Une forte urbanisation entraîne la croissance rapide de villes industrielles comme Manchester, Birmingham ou Lyon. Deux nouvelles classes sociales s’opposent :
- La bourgeoisie industrielle, propriétaire des usines, des machines et des capitaux.
- Le prolétariat ouvrier, qui vend sa force de travail contre un salaire souvent faible, avec des journées de 12 à 14 heures et des conditions de sécurité précaires.

3. Les réponses politiques et syndicales :
Face à la « question sociale », les ouvriers s’organisent en syndicats pour réclamer de meilleurs salaires, l’interdiction du travail des enfants et la réduction du temps de travail. Parallèlement, de nouveaux courants de pensée apparaissent, notamment le libéralisme économique (Adam Smith, 1776) et le socialisme.

Formule de productivité simple utilisée pour mesurer l’impact de la mécanisation :
Productivité = Production totale / Quantité de travail (heures travaillées).`,
  },
  {
    id: 'ar-newton-laws',
    label: 'الفيزياء (العربية)',
    language: 'Arabic',
    subject: 'Physics',
    title: 'قوانين نيوتن للحركة',
    text: `تُعد قوانين نيوتن للحركة، التي نشرها العالم إسحاق نيوتن عام 1687 في كتابه «الأصول الرياضية للفلسفة الطبيعية»، حجر الأساس في الميكانيكا الكلاسيكية. تشرح هذه القوانين العلاقة بين القوة المؤثرة على جسم وحالته الحركية.

القانون الأول لنيوتن (قانون القصور الذاتي):
يبقى الجسم الساكن ساكناً، ويبقى الجسم المتحرك بسرعة ثابتة وفي خط مستقيم على حالته، ما لم تؤثر فيه قوة خارجية محصلة تغير من حالته الحركية.
المفهوم الأساسي: القصور الذاتي هو ميل الجسم لمقاومة أي تغيير في حالته الحركية، ويزداد بازدياد كتلة الجسم.

القانون الثاني لنيوتن (قانون التسارع):
يتناسب تسارع الجسم طردياً مع القوة المحصلة المؤثرة فيه، وعكسياً مع كتلته، ويكون التسارع في اتجاه القوة المحصلة نفسه.
الصيغة الرياضية:
F = m × a
حيث F هي القوة المحصلة بوحدة النيوتن (N)، وm هي الكتلة بوحدة الكيلوغرام (kg)، وa هو التسارع بوحدة (m/s²).

القانون الثالث لنيوتن (الفعل ورد الفعل):
لكل فعل رد فعل مساوٍ له في المقدار ومعاكس له في الاتجاه.
مهم للتذكر: تؤثر قوتا الفعل ورد الفعل دائماً على جسمين مختلفين، ولذلك لا تلغي إحداهما الأخرى.

مثال تطبيقي:
عندما ندفع عربة تسوق كتلتها 10 كجم بقوة محصلة مقدارها 20 نيوتن، فإن تسارع العربة يساوي:
a = F / m = 20 / 10 = 2 m/s².

تعريفات أساسية:
- القوة (Force): مؤثر خارجي يغير أو يحاول تغيير حالة الجسم الحركية.
- الكتلة (Mass): مقدار ما يحتويه الجسم من مادة وتُقاس بالكيلوغرام، وهي مقياس للقصور الذاتي.
- الوزن (Weight): قوة جذب الأرض للجسم، ويُحسب بالصيغة W = m × g حيث g ≈ 9.8 m/s².`,
  },
];
