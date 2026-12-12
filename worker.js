const PUBLIC_HEADER = "question_id,version,subject,grade,unit_major,unit_minor,question_type,question_text,choice_a,choice_b,choice_c,choice_d,correct_answer,explanation,source_url";
const PUBLIC_URL = "https://docs.google.com/spreadsheets/d/1WFYJ-a5V1GBZzr99yglB4MUaW29z-qBze6cZ5m4cM8g/export?format=csv&gid=343531822";

// Pilot: exact approved public 15-cell payloads, existing MASTER ratings only (2026-12-11).
// No unpublished content or internal audit fields. Changed versions/content lose this fallback.
const ION_PILOT_PRIORITY = Object.freeze({"SHR-HS-SCI-20261205-ION-001":["SHR-HS-SCI-20261205-ION-001","v0.1","理科","中3","化学","イオン・中和","4択","水素イオン8個と水酸化物イオン5個を混ぜたモデルで、中和後に余るイオンと数は？","H⁺が3個","OH⁻が3個","H⁺が5個","OH⁻が8個","H⁺が3個","H⁺とOH⁻は1対1で反応する。8−5＝3個のH⁺が余る。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p143/"],"SHR-HS-SCI-20261205-ION-002":["SHR-HS-SCI-20261205-ION-002","v0.1","理科","中3","化学","イオン・中和","4択","水素イオンと水酸化物イオンがそれぞれ6個、9個あるモデルで、中和によって新たにできる水分子の数は？","3個","6個","9個","15個","6個","1組のH⁺とOH⁻から水分子1個が生じるので、少ない方の6個分が反応する。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p143/"],"SHR-HS-SCI-20261205-ION-003":["SHR-HS-SCI-20261205-ION-003","v0.1","理科","中3","化学","イオン・中和","4択","塩酸に水酸化ナトリウム水溶液を少しずつ加える間、沈殿や液の流出がないとき、塩化物イオンの総数はどうなる？","増え続ける","減り続ける","ほぼ変わらない","中性で0になる","ほぼ変わらない","加える液にCl⁻は含まれず、Cl⁻は中和反応で消費されない。液量は増えるが総数はほぼ一定である。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p144/"],"SHR-HS-SCI-20261205-ION-004":["SHR-HS-SCI-20261205-ION-004","v0.1","理科","中3","化学","イオン・中和","4択","塩酸と水酸化ナトリウム水溶液をちょうど中和させた液に電流が流れる理由は？","水素イオンだけが大量に残る","すべての粒子が原子になる","水そのものが金属になる","ナトリウムイオンと塩化物イオンが残る","ナトリウムイオンと塩化物イオンが残る","中性になっても溶けているNa⁺とCl⁻が移動できるため、電流を通す。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p144/"],"SHR-HS-SCI-20261205-ION-005":["SHR-HS-SCI-20261205-ION-005","v0.1","理科","中3","化学","イオン・中和","4択","同じ体積の酸性水溶液A・Bを中和するのに、同じアルカリ性水溶液がAには10mL、Bには30mL必要だった。中和に必要な水酸化物イオンの量はBがAの何倍か？","3倍","1/3倍","2倍","同じ","3倍","加えるアルカリ性水溶液が同じなので、含まれるOH⁻の量は体積に比例する。30÷10＝3。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p143/"],"SHR-HS-SCI-20261205-ION-006":["SHR-HS-SCI-20261205-ION-006","v0.1","理科","中3","化学","イオン・中和","4択","硫酸H₂SO₄の電離を、すべて電離する中学理科のモデルで表すと、硫酸イオン1個に対して生じる水素イオンは何個？","1個","2個","3個","4個","2個","H₂SO₄はモデルでは2H⁺とSO₄²⁻に分かれる。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p145/"],"SHR-HS-SCI-20261205-ION-007":["SHR-HS-SCI-20261205-ION-007","v0.1","理科","中3","化学","イオン・中和","4択","水酸化バリウムBa(OH)₂が完全に電離するモデルで、バリウムイオン3個とともに生じる水酸化物イオンは何個？","3個","2個","6個","9個","6個","Ba²⁺1個に対してOH⁻が2個なので、3×2＝6個である。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p145/"],"SHR-HS-SCI-20261205-ION-008":["SHR-HS-SCI-20261205-ION-008","v0.1","理科","中3","化学","イオン・中和","4択","硫酸と水酸化バリウム水溶液を混ぜたときにできる水に溶けにくい塩は？","塩化ナトリウム","硝酸カリウム","塩化バリウム","硫酸バリウム","硫酸バリウム","硫酸イオンとバリウムイオンが結びつくと、水に溶けにくいBaSO₄が生じる。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p144/"],"SHR-HS-SCI-20261205-ION-009":["SHR-HS-SCI-20261205-ION-009","v0.1","理科","中3","化学","イオン・中和","4択","硫酸に水酸化バリウム水溶液を加える実験で、硫酸イオンがほぼすべて沈殿した後も水酸化バリウム水溶液を加えた。新たに生じる硫酸バリウムの量はどうなる？","ほとんど増えない","加えた量と同じ割合で増え続ける","必ず2倍になる","すべて気体になる","ほとんど増えない","硫酸イオンがほぼなくなると、Ba²⁺を追加しても新たな硫酸バリウムはほとんど生じない。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p145/"],"SHR-HS-SCI-20261205-ION-010":["SHR-HS-SCI-20261205-ION-010","v0.1","理科","中3","化学","イオン・中和","4択","同じ初期温度のうすい塩酸と水酸化ナトリウム水溶液を混ぜ、外部から加熱していないのに液温が上昇した。中和について何がわかる？","必ず吸熱反応である","熱を放出する反応である","温度変化と反応は無関係である","原子が消滅する","熱を放出する反応である","中和では熱が放出されるため、周囲への熱の移動が小さければ液温が上昇する。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p145/"],"SHR-HS-SCI-20261205-ION-011":["SHR-HS-SCI-20261205-ION-011","v0.1","理科","中3","化学","イオン・中和","4択","硝酸と水酸化カリウム水溶液の中和でできる塩を、K⁺とNO₃⁻から考えるとどれか？","KCl","NaNO₃","KNO₃","NaCl","KNO₃","アルカリ由来のK⁺と酸由来のNO₃⁻から硝酸カリウムKNO₃ができる。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p144/"],"SHR-HS-SCI-20261205-ION-012":["SHR-HS-SCI-20261205-ION-012","v0.1","理科","中3","化学","イオン・中和","4択","塩酸をしみこませたろ紙で電気泳動を行い、青色リトマス紙の陰極側が赤くなった。酸性を示す粒子についてどんなことがわかる？","負の電気を帯びている","電気を帯びていない","すべて金属原子である","正の電気を帯びている","正の電気を帯びている","酸性の原因であるH⁺が負の電極へ移動した結果なので、正の電荷をもつことがわかる。","https://r7-kagaku.gakuto-plus.jp/3-3/2-1/"],"SHR-HS-SCI-20261205-ION-013":["SHR-HS-SCI-20261205-ION-013","v0.1","理科","中3","化学","イオン・中和","4択","陽子を12個もつマグネシウム原子がMg²⁺になった。電子の数は？","10個","12個","14個","2個","10個","中性原子の電子は12個。2個放出してMg²⁺になるので10個。","https://r7-kagaku.gakuto-plus.jp/3-3/1-2/3p126/"],"SHR-HS-SCI-20261205-ION-014":["SHR-HS-SCI-20261205-ION-014","v0.1","理科","中3","化学","イオン・中和","4択","原子がイオンになるとき、通常変化しないものは？","電子の数","原子核の陽子の数","粒子全体の電荷","電子と陽子の数の差","原子核の陽子の数","イオンは電子を受け取ったり放出したりしてできる。原子核の陽子の数は変わらない。","https://r7-kagaku.gakuto-plus.jp/3-3/1-2/3p126/"],"SHR-HS-SCI-20261205-ION-015":["SHR-HS-SCI-20261205-ION-015","v0.1","理科","中3","化学","イオン・中和","4択","水酸化物イオンOH⁻について正しい説明は？","酸素原子だけからなる","水素原子だけからなる","酸素と水素の原子からなる原子団が負の電荷をもつ","酸素と水素がそれぞれ独立した陽イオンである","酸素と水素の原子からなる原子団が負の電荷をもつ","OH⁻は酸素原子1個と水素原子1個が結びついた原子団で、全体として−1の電荷をもつ。","https://r7-kagaku.gakuto-plus.jp/3-3/1-2/3p128/"],"SHR-HS-SCI-20261205-ION-016":["SHR-HS-SCI-20261205-ION-016","v0.1","理科","中3","化学","イオン・中和","4択","塩化銅CuCl₂が完全に電離したモデルで、Cu²⁺が4個ある。Cl⁻は何個ある？","2個","4個","6個","8個","8個","Cu²⁺1個にCl⁻2個が対応する。4×2＝8個。","https://r7-kagaku.gakuto-plus.jp/3-3/1-2/3p127/"],"SHR-HS-SCI-20261205-ION-017":["SHR-HS-SCI-20261205-ION-017","v0.1","理科","中3","化学","イオン・中和","4択","陽イオンがNa⁺3個とCa²⁺2個だけの電気的に中性な水溶液モデルがある。陰イオンがCl⁻だけなら何個必要？","7個","5個","3個","2個","7個","正の電荷は3×1＋2×2＝7。Cl⁻は1個につき−1なので7個必要。","https://r7-kagaku.gakuto-plus.jp/3-3/1-2/"],"SHR-HS-SCI-20261205-ION-018":["SHR-HS-SCI-20261205-ION-018","v0.1","理科","中3","化学","イオン・中和","4択","25℃のうすい塩酸に純水を加えて薄めると、pHはどう変化する？","低くなり続ける","7に近づく","必ず7を超える","常に変わらない","7に近づく","薄めると水素イオンの濃度が下がり、酸性が弱くなるのでpHは7に近づく。","https://r7-kagaku.gakuto-plus.jp/3-3/2-1/3p138/"],"SHR-HS-SCI-20261205-ION-019":["SHR-HS-SCI-20261205-ION-019","v0.1","理科","中3","化学","イオン・中和","4択","複数の水溶液の酸性・アルカリ性を同じガラス棒で調べるとき、液を替えるたびに蒸留水で洗う理由は？","溶液の体積を増やすため","ガラス棒の電気を強くするため","前の水溶液の混入を防ぐため","必ず中性にするため","前の水溶液の混入を防ぐため","別の水溶液が混ざると指示薬の色などが変わり、正しい判定ができなくなる。","https://r7-kagaku.gakuto-plus.jp/3-3/2-1/3p132/"],"SHR-HS-SCI-20261205-ION-020":["SHR-HS-SCI-20261205-ION-020","v0.1","理科","中3","化学","イオン・中和","4択","BTB溶液を加えた水酸化ナトリウム水溶液にうすい塩酸を少しずつ加え、十分に酸性になるまで変化を観察した。色の順序は？","黄色→緑色→青色","緑色→黄色→青色","青色→黄色→緑色","青色→緑色→黄色","青色→緑色→黄色","アルカリ性から中性を経て酸性になるため、青色、緑色、黄色の順になる。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p142/"],"SHR-HS-SCI-20261205-ION-021":["SHR-HS-SCI-20261205-ION-021","v0.1","理科","中3","化学","イオン・中和","4択","一定量のうすい塩酸を中和するのにある水酸化ナトリウム水溶液が20mL必要だった。元の塩酸に純水だけを加えて全量を2倍にしてから中和するには、同じアルカリ液が何mL必要？","20mL","10mL","40mL","80mL","20mL","水だけを加えても中和に必要な水素イオンの物質量は変わらない（強酸の中和モデル）。必要なアルカリ液も20mLのまま。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p143/"],"SHR-HS-SCI-20261205-ION-022":["SHR-HS-SCI-20261205-ION-022","v0.1","理科","中3","化学","イオン・中和","4択","同じ濃度の水酸化ナトリウム水溶液を使い、塩酸Aを10mL、塩酸Bを20mLずつ中和したところ、どちらもアルカリ液が15mL必要だった。塩酸AとBの濃度の比は？","1：2","2：1","1：1","3：1","2：1","中和に必要な量が等しいので、酸の全量は等しい。体積が半分のAは濃度がBの2倍。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p143/"],"SHR-HS-SCI-20261205-ION-023":["SHR-HS-SCI-20261205-ION-023","v0.1","理科","中3","化学","イオン・中和","4択","硫酸イオンSO₄²⁻とバリウムイオンBa²⁺が結びついて沈殿するモデルで、硫酸イオンが7個、バリウムイオンが4個ある。生じる硫酸バリウムの組は何組？","3組","7組","4組","11組","4組","SO₄²⁻とBa²⁺が1対1で結びつく。少ないBa²⁺が4個なので4組できる。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p145/"],"SHR-HS-SCI-20261205-ION-024":["SHR-HS-SCI-20261205-ION-024","v0.1","理科","中3","化学","イオン・中和","4択","塩酸と水酸化ナトリウム水溶液をちょうど中和させた透明な液から水を蒸発させると結晶が得られた。これが示すことは？","中和するとすべての物質が消える","水だけができ塩は生じない","中和すると金属のナトリウムが生じる","水に溶けていた塩を取り出せる","水に溶けていた塩を取り出せる","中和後にも塩の成分は水溶液中にイオンとして残る。水を除くことで塩化ナトリウムの結晶として取り出せる。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p144/"],"SC-SCI-CHE-000256":["SC-SCI-CHE-000256","v1.0","理科","中3","化学","イオン・中和","4択","同じ体積のうすい塩酸A・BにBTB溶液を加えると、どちらも黄色になった。この結果だけから、同じ水酸化ナトリウム水溶液でそれぞれを中和するのに必要な体積についていえることは？","必ずAの方が多い","必ずBの方が多い","必ず等しい","どちらが多いかは判断できない","どちらが多いかは判断できない","黄色から両方が酸性であることは分かるが、水素イオンの量が等しいとは限らない。中和に必要なアルカリの量を比べるには、濃度などの追加情報が必要である。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p142/"],"SC-SCI-CHE-000257":["SC-SCI-CHE-000257","v1.0","理科","中3","化学","イオン・中和","4択","塩酸と水酸化ナトリウム水溶液を混ぜる粒子モデルで、混合前にはH⁺4個、Cl⁻4個、Na⁺3個、OH⁻3個がある。中和が十分に進んだ後、残るイオンの総数は何個？ 水の電離は考えない。","4個","6個","8個","14個","8個","H⁺とOH⁻が3組反応して水になる。H⁺1個、Cl⁻4個、Na⁺3個が残るため、合計1＋4＋3＝8個。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p143/"],"SC-SCI-ADD-000026":["SC-SCI-ADD-000026","web-import-v0.2","理科","中3","化学","イオン・中和","4択","電解質の水溶液に電流が流れる主な理由は？","イオンが移動するから","分子がすべて蒸発するから","水が金属になるから","電子だけが水中を自由に動くから","イオンが移動するから","電解質は水に溶けるとイオンに分かれ、そのイオンが移動することで電流が流れます。","https://www.mext.go.jp/content/20240919-mxt_kyoiku01-100002608.pdf"],"SC-SCI-ADD-000027":["SC-SCI-ADD-000027","web-import-v0.2","理科","中3","化学","イオン・中和","4択","BTB溶液が青色になる水溶液の性質は？","アルカリ性","酸性","中性","どれでもない","アルカリ性","BTB溶液はアルカリ性で青色、酸性で黄色、中性付近で緑色になります。","https://www.mext.go.jp/content/20240919-mxt_kyoiku01-100002608.pdf"],"SC-SCI-ADD-000028":["SC-SCI-ADD-000028","web-import-v0.2","理科","中3","化学","イオン・中和","4択","水素イオンH⁺と水酸化物イオンOH⁻が反応してできるものは？","水","水素","酸素","食塩","水","中和では水素イオンと水酸化物イオンが結びついて水になります。","https://www.mext.go.jp/content/20240919-mxt_kyoiku01-100002608.pdf"],"SC-SCI-LAG-000020":["SC-SCI-LAG-000020","web-import-v0.2","理科","中3","化学","イオン・中和","4択","アルカリ性の水溶液に共通して含まれ、アルカリ性の性質に関わるイオンは？","水酸化物イオン","水素イオン","塩化物イオン","銅イオン","水酸化物イオン","アルカリ性の水溶液には共通して水酸化物イオンOH⁻が含まれます。","https://www.mext.go.jp/content/20240919-mxt_kyoiku01-100002608.pdf"]});

// Shared reviewed-priority registry for science. Only existing approved public 15-cell rows.
// Ratings are independent of unit membership; a changed payload must be reviewed again.
const SCIENCE_REVIEWED_PRIORITY = Object.freeze({"SC-SCI-CHE-000133":[3,["SC-SCI-CHE-000133","v0.6","理科","中1","化学","溶解度","4択","水100gに、60℃では50gまで、20℃では30gまで溶ける物質がある。60℃でこの物質50gを水100gに溶かした水溶液を20℃まで冷やすと、何gの結晶が出る？","20g","30g","50g","80g","20g","50−30＝20gが溶けきれず結晶として出ます。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-SCI-CHE-000172":[3,["SC-SCI-CHE-000172","v0.7-c1","理科","中1","化学","溶解度","4択","80℃で水100gに60g溶け、20℃では水100gに20g溶ける物質がある。水100gで作った80℃の飽和水溶液を、水が蒸発しないように20℃まで冷やすと何g析出する？","20g","40g","60g","80g","40g","60−20＝40g。水100gあたり20gが溶けたままなので、40gが析出する。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-SCI-CHE-000220":[3,["SC-SCI-CHE-000220","v0.8-c1","理科","中1","化学","再結晶","4択","高温でよく溶け、低温では溶けにくい物質は、飽和水溶液を冷やして行う再結晶に適している。なぜ？","冷却時に溶けきれない量が多くなるから","必ず水に全く溶けないから","冷却すると密度が0になるから","冷却すると気体になるから","冷却時に溶けきれない量が多くなるから","高温と低温の溶解度の差が大きいほど、同量の水から冷却によって多くの結晶を取り出せる。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-SCI-CHE-000252":[2,["SC-SCI-CHE-000252","v0.9","理科","中1","化学","溶解度大問","4択","再結晶で析出した固体の結晶を含む水溶液をろ過するとき、ろ紙上に残るものは？","結晶","水だけ","溶けた物質だけ","気体","結晶","ろ過では固体の結晶がろ紙上に残ります。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-SCI-CHE-000254":[2,["SC-SCI-CHE-000254","v0.9","理科","中1","化学","溶解度大問","4択","高温で飽和水溶液を作るとき、水を半分にしたら溶ける最大量はどうなる？","半分","2倍","同じ","4倍","半分","同温度なら溶ける量は水の量に比例します。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-SCI-CHE-000255":[2,["SC-SCI-CHE-000255","v1.0","理科","中1","化学","溶解度大問","4択","水に対する溶解度が低温では小さく、高温では大きい物質を再結晶させた。結晶の表面に付いた不純物を含む水溶液を取り除きたい。結晶自体が溶ける量をなるべく少なくする洗い方は？","少量の冷水で手早く洗う","大量の熱湯で洗う","大量の温水に長時間浸す","水を加えて沸騰させる","少量の冷水で手早く洗う","低温では目的物の溶解度が小さいため、少量の冷水で手早く洗えば、結晶が溶けて失われる量を抑えながら表面の水溶液を取り除けます。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-SCI-CHE-000095":[3,["SC-SCI-CHE-000095","v1.2","理科","中1","化学","溶解度","4択","一定温度で水100gに最大36g溶ける物質を40g入れた。溶け残る量は？","0g","4g","36g","40g","4g","最大36gまで溶けるので、40−36＝4gが溶け残ります。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-SCI-GAP33-000014":[2,["SC-SCI-GAP33-000014","gap33-draft-v1.1","理科","中1","化学","溶解度","4択","20℃の水100gにある物質が最大30g溶ける。同じ温度の水200gには最大何g溶ける？","30g","15g","230g","60g","60g","同じ温度では水の質量が2倍になると溶ける限界量も2倍。30×2＝60g。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/1p067/"]],"SC-SCI-GAP36-000056":[3,["SC-SCI-GAP36-000056","sci-basic-audit20261202-v5","理科","中1〜中3","化学","現象・しくみの理解","4択","固体をいったん溶媒に溶かし、冷却や溶媒の蒸発によって結晶として取り出す操作は？","ろ過","蒸留","再結晶","電気分解","再結晶","再結晶は、溶けている物質を再び結晶にする操作。温度による溶解度の違いなどを利用して純度を高めることができる。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SC-SCI-GAP36-000059":[3,["SC-SCI-GAP36-000059","sci-basic-audit20261202-v5","理科","中1〜中3","化学","現象・しくみの理解","4択","一定の温度で、ある溶質が水に限界まで溶けている水溶液は？","純水","不飽和水溶液","混合気体","飽和水溶液","飽和水溶液","溶質がその温度で溶ける限界量に達した水溶液。溶解度は物質や温度によって異なる。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/1p067/"]],"SHR-HS-SCI-20261212-SOL-001":[3,["SHR-HS-SCI-20261212-SOL-001","v0.1","理科","中1","化学","溶解度","4択","20℃で水100gに物質Xが最大40g溶ける。水100gにXを25g溶かした液は、同じ温度でどの状態にある？","まだXを溶かせる水溶液","飽和水溶液でこれ以上溶けない","Xが15g溶け残った水溶液","水が15g蒸発した水溶液","まだXを溶かせる水溶液","25gは限界の40gより少ないので、あと15gまで溶かせる。飽和していない。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-002":[3,["SHR-HS-SCI-20261212-SOL-002","v0.1","理科","中1","化学","溶解度","4択","ある温度で水100gに物質Xが最大25g溶ける。Xを40gすべて溶かすために必要な水は最少何g？","100g","160g","125g","200g","160g","水1gあたりXが0.25g溶ける。必要な水は40÷0.25＝160g。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-003":[3,["SHR-HS-SCI-20261212-SOL-003","v0.1","理科","中1","化学","溶解度","4択","一定温度で物質Xの溶解度は水100gあたり30gである。水100gの飽和水溶液から水だけが20g蒸発し、十分に時間がたった。結晶は何g生じる？","20g","24g","6g","30g","6g","残りの水は80gなので、溶けていられるXは30×80÷100＝24g。最初の30gとの差6gが結晶になる。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-004":[3,["SHR-HS-SCI-20261212-SOL-004","v0.1","理科","中1","化学","溶解度","4択","物質Aは20℃で水100gに35g、60℃で38g溶ける。物質Bは20℃で15g、60℃で80g溶ける。60℃の飽和水溶液を20℃まで冷やすだけで溶質を多く取り出したい。どちらが適している？（水の量は同じとする）","A。20℃の溶解度が大きいから","A。温度による変化が小さいから","どちらも同じ量が出る","B。温度による溶解度の差が大きいから","B。温度による溶解度の差が大きいから","水100gの場合、冷却で出る結晶はAが3g、Bが65g。冷却による回収には溶解度の差が大きいBが適している。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-005":[2,["SHR-HS-SCI-20261212-SOL-005","v0.1","理科","中1","化学","溶解度","4択","同じ温度・同じ量の水に、同じ固体の粉末と大きな粒をそれぞれ十分な量入れた。温度を一定に保ち、十分にかき混ぜて溶ける量が変化しなくなったとき、溶けた質量はどうなる？","両方とも同じ","粉末の方が必ず多い","大きな粒の方が必ず多い","粉末だけが全部溶ける","両方とも同じ","粒の大きさは溶ける速さに影響するが、同じ物質・温度・水の量で飽和に達したときの溶解量は同じである。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-006":[3,["SHR-HS-SCI-20261212-SOL-006","v0.1","理科","中1","化学","溶解度","4択","物質Xの溶解度は60℃で水100gあたり70g、20℃で30gである。60℃の水100gにXを20g溶かし、水を蒸発させず20℃まで冷やした。十分に時間がたったとき、結晶はどうなる？","結晶は生じない","10gの結晶が生じる","40gの結晶が生じる","20gすべてが結晶になる","結晶は生じない","20℃でも30gまで溶けるため、20gは全量溶けたままである。冷却前の水溶液が飽和しているとは限らない。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-007":[3,["SHR-HS-SCI-20261212-SOL-007","v0.1","理科","中1","化学","溶解度","4択","水100gに物質Xが溶ける最大質量は、20℃で18g、30℃で25g、40℃で35g、50℃で48gである。水100gにXを32g入れ、十分に混ぜたとき、全量が溶ける温度として、示された4つの中で最も低いものは？","30℃","40℃","20℃","50℃","40℃","32g以上溶ける条件は40℃と50℃。示された温度のうち低い方は40℃である。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-008":[2,["SHR-HS-SCI-20261212-SOL-008","v0.1","理科","中1","化学","溶解度","4択","水100gに物質Xを40g溶かし、冷やして結晶を析出させた。結晶を取り除かず水も蒸発させないまま、溶解度が水100gあたり50gとなる温度まで再び温め、十分に混ぜた。結晶はどうなる？","すべて残る","半分だけ残る","すべて溶ける","最初より増える","すべて溶ける","Xの全質量40gは、温めたときの溶解限界50gより小さいため、結晶はすべて溶ける。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-009":[3,["SHR-HS-SCI-20261212-SOL-009","v0.1","理科","中1","化学","溶解度","4択","温度による溶解度の変化が小さい固体Xの飽和水溶液がある。Xは加熱中に分解しないものとする。冷却ではほとんど結晶が出なかったとき、さらにXを取り出す方法として適切なのは？","水を加えて薄める","冷却せず普通のろ紙でろ過するだけ","水溶液を別の容器に移すだけ","水を一部蒸発させる","水を一部蒸発させる","水の量が減ると溶けていられるXの量も減る。温度変化による溶解度差が小さい物質の回収には、溶媒を減らす方法が有効である。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-010":[3,["SHR-HS-SCI-20261212-SOL-010","v0.1","理科","中1","化学","溶解度","4択","固体Xに、水に溶けない砂が少量混ざっている。Xは高温の水によく溶け、低温では溶けにくい。温水にXを溶かした後、砂を先に分離してXの結晶を得たい。最も適切な順序は？","温かいうちにろ過し、得られた液を冷やして結晶を回収する","冷やしてXと砂を一緒にろ過し、その固体を完成品とする","水を加え続け、砂もXも完全に溶かす","温かいうちにろ過し、ろ紙に残った砂だけを回収する","温かいうちにろ過し、得られた液を冷やして結晶を回収する","温かいうちにろ過すると不溶性の砂を除き、溶けたXをろ液に残せる。そのろ液を冷やせばXの結晶を回収できる。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-011":[3,["SHR-HS-SCI-20261212-SOL-011","v0.1","理科","中1","化学","溶解度","4択","水100gを基準とした固体の溶解度曲線を作る。横軸を水温（℃）とした場合、縦軸に表す量は？","水100gに溶ける溶質の最大質量（g）","水溶液全体の体積（mL）","溶かす前の水の温度（℃）","水溶液全体の質量（g）","水100gに溶ける溶質の最大質量（g）","溶解度は一定温度の水100gに溶ける物質の最大質量である。縦軸を溶解度、横軸を温度にすると温度による変化を比較できる。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-012":[3,["SHR-HS-SCI-20261212-SOL-012","v0.1","理科","中1","化学","溶解度","4択","物質AとBの溶解度曲線が40℃で交わっている。40℃の水100gずつを使って、それぞれ別々に飽和水溶液を作った。溶けた溶質の質量についていえることは？","Aの方が必ず大きい","AとBで等しい","Bの方が必ず大きい","水の量が違うので比較できない","AとBで等しい","交点では同じ温度における溶解度が等しい。水の質量も同じなので溶ける最大質量は等しい。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-013":[3,["SHR-HS-SCI-20261212-SOL-013","v0.1","理科","中1","化学","溶解度","4択","20℃で水100gに最大25g溶ける固体を、水100gにちょうど25g入れ、完全に溶かした。温度も水の量も変えないとき、この液について正しい説明は？","固体が残っていないので必ず不飽和である","液が透明なので水だけである","固体が残っていなくても飽和している","さらに25g溶ける","固体が残っていなくても飽和している","飽和は溶けた量が限界に達した状態である。限界ちょうどの量が溶ければ、容器の底に固体がなくても飽和水溶液である。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-014":[3,["SHR-HS-SCI-20261212-SOL-014","v0.1","理科","中1","化学","溶解度","4択","20℃で物質Aは水50gに最大15g、物質Bは水200gに最大50g溶けた。水100gあたりの溶解度を比べるとどうなる？","Bの方が25g大きい","等しい","Bの方が5g大きい","Aの方が5g大きい","Aの方が5g大きい","Aは15×2＝30g、Bは50÷2＝25g。水100gあたりにそろえるとAの溶解度が5g大きい。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-015":[3,["SHR-HS-SCI-20261212-SOL-015","v0.1","理科","中1","化学","溶解度","4択","ある温度の飽和水溶液65gから水だけを完全に蒸発させたところ、分解や飛散を起こさず固体15gが得られた。この温度での溶解度は水100gあたり何g？","30g","約23g","15g","50g","30g","水の質量は65−15＝50g。水100gでは15×100÷50＝30g溶ける。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-016":[3,["SHR-HS-SCI-20261212-SOL-016","v0.1","理科","中1","化学","溶解度","4択","水温が溶解度に与える影響を調べるため、同じ固体を異なる温度の水に十分な量入れて比較する。水温以外の条件として最も適切なものは？","水の質量も温度に合わせて変える","水の質量をそろえ、各温度で十分に混ぜる","温度ごとに別の固体を用いる","低温側だけ溶ける前に測定する","水の質量をそろえ、各温度で十分に混ぜる","温度だけの影響を調べるには、物質の種類と水の質量をそろえ、それぞれの温度で飽和に達してから比較する。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-017":[3,["SHR-HS-SCI-20261212-SOL-017","v0.1","理科","中1","化学","溶解度","4択","温めた水溶液を冷却して新しくできる結晶の量を調べたい。温めた段階ですでに溶け残った固体がある。冷やす前に上澄み液だけを別の容器へ移す理由は？","水溶液の温度を必ず上げるため","上澄み液には溶質が存在しないため","最初からあった固体と新しく析出する固体を区別するため","溶け残った固体の質量を増やすため","最初からあった固体と新しく析出する固体を区別するため","初めから溶け残った固体を除くことで、冷却によって新たに析出した結晶と混ざらないようにできる。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-018":[2,["SHR-HS-SCI-20261212-SOL-018","v0.1","理科","中1","化学","溶解度","4択","二種類の無色の水溶液から固体を取り出すと、結晶の形が異なっていた。この観察について最も適切な判断は？","結晶の形だけで必ず化学式まで確定できる","無色の水溶液から出たので両方とも水である","結晶の形は物質の種類と全く関係がない","結晶の形は物質を区別する手がかりになる","結晶の形は物質を区別する手がかりになる","物質によって特徴的な結晶の形があるため、種類を調べる手がかりになる。ただし形だけで物質の種類を必ず確定できるわけではない。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-019":[3,["SHR-HS-SCI-20261212-SOL-019","v0.1","理科","中1","化学","溶解度","4択","水100gに固体Xが40g、少量の不純物Yが2g溶けている。冷却後の溶解限界はXが10g、Yが8gであり、互いの溶解度への影響や結晶への取り込みは無視する。析出する固体は？","主にXの結晶30g","Yの結晶2gだけ","X40gとY2gの全量","X10gとY8g","主にXの結晶30g","Xは40−10＝30g析出する。Yは2gしかなく冷却後も8gまで溶けるため、溶液に残る。再結晶でXを不純物から分離できる。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]],"SHR-HS-SCI-20261212-SOL-020":[3,["SHR-HS-SCI-20261212-SOL-020","v0.1","理科","中1","化学","溶解度","4択","水溶液から溶質の結晶を析出させた。水や溶質が容器の外に出ていないとき、冷却前後で液体中の溶質と結晶中の溶質を合わせた質量はどうなる？","結晶ができた分だけ増える","変わらない","結晶ができた分だけ減る","必ず半分になる","変わらない","溶質は冷却で液体中から固体へ移るが、容器外へ出ていないので、溶けている分と析出した分を合わせた質量は保存される。","https://r7-kagaku.gakuto-plus.jp/1-2/2-2/"]]});
// Generated from separately verified public snapshots. No private evidence is embedded.
const GENERATED_REVIEWED_PRIORITY = Object.freeze({"SC-MAT-NUM-000119":[2,["SC-MAT-NUM-000119","v0.4","数学","中1","数と式","規則性","4択","1から始め、3ずつ増える数の並び（1,4,7,10,…）の10番目の数は？","28","30","31","25","28","1番目の1に、3を9回加えるので1＋3×9＝28です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-MAT-NUM-000120":[3,["SC-MAT-NUM-000120","v0.3","数学","中1","数と式","規則性","4択","正方形を横一列につなげる。1個で4本、2個で7本、3個で10本の棒を使う。n個では何本？","4n","4n−1","3n","3n＋1","3n＋1","1個目は4本です。正方形を1個横につなぐごとに、前の正方形と1辺を共有するため増える棒は3本ずつです。したがって4＋3(n−1)＝3n＋1。『最初の個数＋増え方×(n−1)』で考えると整理しやすいです。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-MAT-NUM-000160":[3,["SC-MAT-NUM-000160","v0.3.1","数学","中1","数と式","規則性","4択","2、5、8、11、…と、初めの数が2で以後3ずつ増える数の並びがある。n番目（nは正の整数）を表す式は？","2n＋1","3n−1","3n＋2","5n−3","3n−1","初めの2に、3をn−1回加える。2＋3(n−1)＝3n−1。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-MAT-NUM-000161":[2,["SC-MAT-NUM-000161","v0.3.1","数学","中3","数と式","規則性","4択","最初の数を1とし、3、5、7、9、…と続く奇数を順に1つずつ足して、1、4、9、16、25、…と数を並べる。n番目の数を表す式は？（nは正の整数。）","n＋3","2n","n²","n²＋1","n²","1＝1²、4＝2²、9＝3²、16＝4²。次の平方数との差は( n＋1 )²−n²＝2n＋1で、指定された奇数を足す規則と一致するので、n番目はn²です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-MAT-NUM-000183":[2,["SC-MAT-NUM-000183","v0.3.1","数学","中3","数と式","規則性","4択","図形を1段目に1個、2段目に3個、3段目に5個と、1段進むごとに2個ずつ増やして並べる。n段目の個数は？（nは正の整数。）","n","2n","2n−1","n²","2n−1","1段目は1個で、n段目までに2個ずつ(n−1)回増える。1＋2(n−1)＝2n−1個。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-MAT-NUM-000184":[3,["SC-MAT-NUM-000184","v0.3","数学","中3","数と式","規則性","4択","1段目からn段目まで、1,3,5,…,2n−1個を並べたとき、合計個数は？","n(n−1)","n²","2n²","n(n＋1)","n²","1＋3＋5＋…＋(2n−1)は、1段ずつ増やして正方形を作ると考えると理解しやすいです。1段目までで1＝1²、2段目までで1＋3＝4＝2²、3段目までで9＝3²。したがってn段目までの合計はn²です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-MAT-NUM-000185":[2,["SC-MAT-NUM-000185","v0.3.1","数学","中3","数と式","規則性","4択","最初の数が2で、次の数が前の数より3ずつ大きくなる数の並びがある。47は何番目の数？","15番目","16番目","17番目","18番目","16番目","n番目の数は2＋3(n−1)＝3n−1。3n−1＝47より、3n＝48、n＝16です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SC-SCI-GAP32-000030":[3,["SC-SCI-GAP32-000030","gap32-draft-v1.1","理科","中3","化学","酸・アルカリ・イオン","4択","原子が電子を受け取ってできる、負の電気を帯びた粒子は？","二酸化炭素","融解","質量保存の法則","陰イオン","陰イオン","電子を受け取ると負の電荷を持つ陰イオンになる。","https://r7-kagaku.gakuto-plus.jp/3-3/1-2/"]],"SC-SCI-GAP32-000031":[3,["SC-SCI-GAP32-000031","gap32-draft-v1.1","理科","中3","化学","酸・アルカリ・イオン","4択","水に溶けてイオンに分かれ、水溶液が電流を流すようになる物質は？","凝固","発熱反応","電解質","酸素","電解質","電解質が水に溶けるとイオンが生じ、イオンが移動して電流が流れる。","https://r7-kagaku.gakuto-plus.jp/3-3/1-2/"]],"SC-SCI-GAP32-000032":[3,["SC-SCI-GAP32-000032","gap32-draft-v1.1","理科","中3","化学","酸・アルカリ・イオン","4択","砂糖のように、水に溶けても電離せず、水溶液が電流をほとんど流さない物質は？","単体","非電解質","水素","蒸留","非電解質","非電解質は水に溶けてもイオンを生じないため、電流をほとんど流さない。","https://r7-kagaku.gakuto-plus.jp/3-3/1-2/3p128/"]],"SC-SCI-GAP32-000034":[2,["SC-SCI-GAP32-000034","gap32-draft-v1.1","理科","中3","化学","酸・アルカリ","4択","水溶液の酸性・アルカリ性の程度を表す数値の尺度は？","還元","再結晶","混合物","pH","pH","pHは酸性・アルカリ性の程度を表す。常温では中性はおよそ7。","https://r7-kagaku.gakuto-plus.jp/3-3/2-1/"]],"SC-SCI-GAP32-000035":[3,["SC-SCI-GAP32-000035","gap32-draft-v1.1","理科","中3","化学","指示薬","4択","酸性で黄色、中性で緑色、アルカリ性で青色になる指示薬は？","リトマス溶液","フェノールフタレイン溶液","BTB溶液","ヨウ素液","BTB溶液","BTB溶液は酸性・中性・アルカリ性で黄・緑・青に変化する。","https://r7-kagaku.gakuto-plus.jp/3-3/2-2/3p142/"]],"SC-SCI-GAP32-000036":[2,["SC-SCI-GAP32-000036","gap32-draft-v1.1","理科","中1","化学","指示薬","4択","酸性・中性で無色、アルカリ性が十分強くなると赤色になる指示薬は？","BTB溶液","フェノールフタレイン溶液","ヨウ素液","リトマス溶液","フェノールフタレイン溶液","フェノールフタレイン溶液は酸性・中性では無色で、一定以上のpHで赤色系に変化する。","https://r7-kagaku.gakuto-plus.jp/1-2/2-3/"]],"SHR-HS-MAT-20261206-PAT-001":[1,["SHR-HS-MAT-20261206-PAT-001","v0.1","数学","中1","数と式","規則性","4択","赤、青、黄、緑の4色をこの順に繰り返して並べる。左から37番目の色は？","赤","青","黄","緑","赤","37＝4×9＋1なので、周期の最初の色である赤です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-002":[2,["SHR-HS-MAT-20261206-PAT-002","v0.1","数学","中1","数と式","規則性","4択","○、○、△、□の4個を1組として繰り返す。最初の26個のうち○は何個？","12個","13個","14個","15個","14個","26＝4×6＋2。6組に○が12個あり、残り2個はどちらも○なので14個です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-003":[1,["SHR-HS-MAT-20261206-PAT-003","v0.1","数学","中1","数と式","規則性","4択","1、2、4、7、11、…と、隣り合う数の差が1、2、3、4、…と1ずつ増える。次の数は？","15","16","17","18","16","11の次は差が5になるため、11＋5＝16です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-004":[1,["SHR-HS-MAT-20261206-PAT-004","v0.2","数学","中1","数と式","規則性","4択","最初の数は3とする。次の数を作るたびに「2倍する」「1を引く」を1回ずつ交互に行う。最初は2倍する。最初の数を1番目としたとき、5番目の数は？","8","9","10","11","9","1番目から順に3、6、5、10、9。1回の操作ごとに次の数ができるので、5番目は9です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-005":[3,["SHR-HS-MAT-20261206-PAT-005","v0.1","数学","中1","数と式","規則性","4択","縦2行、横n列の正方形を隙間なく並べ、各辺を1本の棒で作る。共有する辺は1本と数える。必要な棒の本数は？（nは正の整数。）","4n","5n＋2","6n","7n＋2","5n＋2","横向きの棒は3行にn本ずつで3n本。縦向きはn＋1列に2本ずつで2(n＋1)本。合計5n＋2本です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-006":[1,["SHR-HS-MAT-20261206-PAT-006","v0.1","数学","中1","数と式","規則性","4択","最初に1枚の紙がある。毎回、手元のすべての紙を2つに切る。5回切った後の紙の枚数は？","10枚","16枚","25枚","32枚","32枚","切るたびに枚数が2倍になります。1→2→4→8→16→32なので32枚です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-007":[3,["SHR-HS-MAT-20261206-PAT-007","v0.1","数学","中3","数と式","規則性","4択","1段目に1個、2段目に2個、…、n段目にn個の石を置く。全段の合計を表す式は？（nは正の整数。）","n²","n(n＋1)/2","n(n−1)/2","2n＋1","n(n＋1)/2","1＋2＋…＋nを逆順の同じ並びと足すと、n＋1がn組できます。2で割るとn(n＋1)/2です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-008":[2,["SHR-HS-MAT-20261206-PAT-008","v0.1","数学","中3","数と式","規則性","4択","縦横に同じ個数の石を並べ、n×nの正方形を作る。これを(n＋1)×(n＋1)に広げるとき、増える石の個数は？（nは正の整数。）","n＋1","2n","2n＋1","n²＋1","2n＋1","(n＋1)²−n²＝n²＋2n＋1−n²＝2n＋1個です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-009":[2,["SHR-HS-MAT-20261206-PAT-009","v0.1","数学","中1","数と式","規則性","4択","n行n列に石を並べ、上下左右の外周にある石だけを残す。nが2以上の整数のとき、残る石は何個？","4n","4n−4","n²−4","2n＋2","4n−4","上下の辺に各n個、左右の辺は角を除いて各n−2個。合計2n＋2(n−2)＝4n−4個です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-010":[2,["SHR-HS-MAT-20261206-PAT-010","v0.1","数学","中1","数と式","規則性","4択","1、−2、3、−4、5、−6、…と、絶対値が1ずつ増え、奇数番目が正、偶数番目が負になる。最初の20個の和は？","−20","−10","0","10","−10","隣り合う2個を組にすると、1−2＝−1、3−4＝−1、…となります。10組なので−10です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-011":[1,["SHR-HS-MAT-20261206-PAT-011","v0.1","数学","中1","数と式","規則性","4択","A、B、A、B、A、B、…と交互に並ぶ。繰り返しの最小の単位は何文字？","1文字","2文字","3文字","4文字","2文字","ABを繰り返せば全体を表せます。AとBは異なるため1文字の繰り返しでは表せません。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-012":[2,["SHR-HS-MAT-20261206-PAT-012","v0.1","数学","中1","数と式","規則性","4択","1番目から、3の倍数の位置に赤い印、4の倍数の位置に青い印を付ける。両方の印が付く位置のうち、30番目より後で最初のものは？","32番目","33番目","36番目","40番目","36番目","両方の印が付く位置は3と4の公倍数、つまり12の倍数です。30より大きい最初の12の倍数は36です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-013":[3,["SHR-HS-MAT-20261206-PAT-013","v0.1","数学","中3","数と式","規則性","4択","1箱目に2個、2箱目に4個、…と、n箱目には2n個の石を入れる。各箱をこの順に満たすとき、合計50個の石で完全に満たせる箱は最大何箱？","5箱","6箱","7箱","8箱","6箱","6箱までの合計は2＋4＋6＋8＋10＋12＝42個。7箱目までにはさらに14個、計56個が必要なので最大6箱です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-014":[1,["SHR-HS-MAT-20261206-PAT-014","v0.1","数学","中1","数と式","規則性","4択","最初の2つの数は2、3であり、3番目以降は直前の2つの数の和とする。6番目の数は？","13","18","21","34","21","2、3、5、8、13、21と続きます。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-015":[1,["SHR-HS-MAT-20261206-PAT-015","v0.1","数学","中1","数と式","規則性","4択","初めの数から毎回同じ数を加えてできる数の並びはどれ？","2、4、8、16","12、9、6、3","1、4、9、16","1、2、4、7","12、9、6、3","隣り合う数の差がすべて−3です。他の並びは差が一定ではありません。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-016":[2,["SHR-HS-MAT-20261206-PAT-016","v0.1","数学","中1","数と式","規則性","4択","Aの並びはn番目が4n＋1、Bの並びはn番目が6n−9である。同じ番号の数が等しくなるのは何番目？（nは正の整数。）","3番目","4番目","5番目","6番目","5番目","4n＋1＝6n−9より10＝2n、n＝5です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-017":[2,["SHR-HS-MAT-20261206-PAT-017","v0.1","数学","中1","数と式","規則性","4択","1から始まる自然数を、1行に5個ずつ左から右へ順に並べる。第n行の左から3番目の数を表す式は？（nは正の整数。）","5n−3","5n−2","5n＋2","3n＋5","5n−2","第n行より前に5(n−1)個あり、その後の3番目なので5(n−1)＋3＝5n−2です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-018":[2,["SHR-HS-MAT-20261206-PAT-018","v0.1","数学","中3","数と式","規則性","4択","第n番目の長方形を、縦n個・横(n＋2)個の石で隙間なく作る。第n番目の石の個数は、n²より何個多い？（nは正の整数。）","2個","n個","2n個","n²個","2n個","長方形の石の個数はn(n＋2)＝n²＋2n。n²との差は2n個です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-019":[1,["SHR-HS-MAT-20261206-PAT-019","v0.1","数学","中1","数と式","規則性","4択","ある模様を1段ずつ増やすと、完成した模様の石の総数は1段で3個、2段で8個、3段で15個、4段で24個となる。4段目だけで新しく加えた石は何個？","7個","8個","9個","24個","9個","4段の総数から3段の総数を引くので24−15＝9個です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-020":[3,["SHR-HS-MAT-20261206-PAT-020","v0.1","数学","中1","数と式","規則性","4択","同じ大きさの立方体n個を、面どうしがぴったり接するよう一列につなぐ。他の立方体と接していない正方形の面の総数を表す式は？（nは正の整数。）","4n","4n＋2","6n−1","6n","4n＋2","立方体には6面あり、接する箇所n−1か所で2面ずつ隠れます。6n−2(n−1)＝4n＋2です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-021":[2,["SHR-HS-MAT-20261206-PAT-021","v0.1","数学","中1","数と式","規則性","4択","1、2、4、8、1、2、4、8、…と4個の数を繰り返す。連続する4個をどの位置から取り出しても必ず成り立つことは？","最初の数は1","和は15","積は15","最後の数は8","和は15","どの位置から始めても1、2、4、8を1回ずつ含み、和は1＋2＋4＋8＝15です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-022":[2,["SHR-HS-MAT-20261206-PAT-022","v0.1","数学","中1","数と式","規則性","4択","1番目の数は5で、以後4ずつ増える並びがある。最初の3個の和と、次の3個の和との差は？（後者から前者を引く。）","12","24","36","48","36","次の3個は対応する最初の3個よりそれぞれ12大きいので、差は12×3＝36です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]],"SHR-HS-MAT-20261206-PAT-023":[3,["SHR-HS-MAT-20261206-PAT-023","v0.1","数学","中1","数と式","規則性","4択","1、10、2、20、3、30、…と、正の整数nとその10倍を交互に並べる。左から30番目と31番目の数の和は？","45","150","165","166","166","30番目は15組目の後半で150、31番目は16組目の前半で16。合計166です。","https://www.mext.go.jp/a_menu/shotou/new-cs/1387016.htm"]]});
function generatedReviewedPriority(cells){const e=Object.hasOwn(GENERATED_REVIEWED_PRIORITY,cells[0])?GENERATED_REVIEWED_PRIORITY[cells[0]]:null;return e&&[1,2,3].includes(e[0])&&exactSciencePayload(e[1],cells)?e[0]:null;}
function exactSciencePayload(expected,cells){return Array.isArray(expected)&&expected.length===15&&cells.length>=15&&expected.every((v,i)=>v===cells[i]);}
function ionPilotPriority(cells){const expected=Object.hasOwn(ION_PILOT_PRIORITY,cells[0])?ION_PILOT_PRIORITY[cells[0]]:null;return exactSciencePayload(expected,cells)?3:null;}
function scienceReviewedPriority(cells){const entry=Object.hasOwn(SCIENCE_REVIEWED_PRIORITY,cells[0])?SCIENCE_REVIEWED_PRIORITY[cells[0]]:null;return entry&&[1,2,3].includes(entry[0])&&exactSciencePayload(entry[1],cells)?entry[0]:ionPilotPriority(cells);}

// Bounded temporary headroom for the growing approved-only publication feed.
// Limit is UTF-16 string code units (not UTF-8 bytes); keep strict parsing and fail-closed behavior.
const MAX_PUBLIC_CSV_CHARS = 4 * 1024 * 1024;

// Read only the isolated publication tab. Never read MASTER or review sheets.
function parsePublicRows(csv) {
  const rows = []; let row = [], cell = "", quoted = false, hasEmptyRecord = false;
  // Skip ordinary text and scan only structural delimiters. Inside quoted cells,
  // commas and newlines are data, so jump straight to the next quote.
  const delimiters = /[",\r\n]/g;
  let pos = 0;
  while (pos < csv.length) {
    if (quoted) {
      const end = csv.indexOf('"', pos);
      if (end < 0) throw Error("Unclosed CSV quote");
      cell += csv.slice(pos, end);
      if (csv[end + 1] === '"') { cell += '"'; pos = end + 2; }
      else { quoted = false; pos = end + 1; }
      continue;
    }
    delimiters.lastIndex = pos;
    const match = delimiters.exec(csv);
    if (!match) { cell += csv.slice(pos); pos = csv.length; break; }
    const i = match.index, c = match[0];
    if (i > pos) cell += csv.slice(pos, i);
    pos = i + 1;
    if (c === '"') {
      if (cell) throw Error("Invalid CSV quote");
      quoted = true;
    } else if (c === ",") { row.push(cell); cell = ""; }
    else {
      if (c === "\r" && csv[pos] === "\n") pos++;
      row.push(cell);
      if (row.some(x => x !== "")) rows.push(row); else if (row.length > 1) hasEmptyRecord = true;
      row = []; cell = "";
    }
  }
  if (quoted) throw Error("Unclosed CSV quote");
  row.push(cell); if (row.some(x => x !== "")) rows.push(row); else if (row.length > 1) hasEmptyRecord = true;
  const legacy = PUBLIC_HEADER.split(",");
  if (!rows.length) throw Error("Unexpected public schema");
  const actual = rows[0].map((v,i)=>i===0?v.replace(/^\uFEFF/,""):v);
  const hasPriority = actual.length===legacy.length+1 && actual[legacy.length]==="priority";
  const header = hasPriority ? [...legacy,"priority"] : legacy;
  if (actual.length!==header.length || actual.some((v,i)=>v!==header[i])) throw Error("Unexpected public schema");
  if(rows.slice(1).some(cells=>cells.length!==header.length)) throw Error("Bad public question row");
  return {header, rows:rows.slice(1), hasPriority, hasEmptyRecord};
}
function legacyPublicCsv(csv){
  const parsed=parsePublicRows(csv);
  // Sheet exports can contain fully empty comma-delimited rows; do not expose phantom question IDs.
  if(!parsed.hasPriority&&!parsed.hasEmptyRecord)return csv;
  const escape=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
  return PUBLIC_HEADER+"\n"+parsed.rows.map(cells=>cells.slice(0,15).map(escape).join(",")).join("\n")+"\n";
}
// Reviewed grade 9 reading priorities for public feed revision v1.0 (2026-12-11).
const ENGLISH_READING_V1_PRIORITY = Object.freeze({
  "SHR-ENG-INSTR-20261211-001": 2,
  "SHR-ENG-INSTR-20261211-002": 3,
  "SHR-ENG-INSTR-20261211-003": 2,
  "SHR-ENG-INSTR-20261211-004": 3,
  "SHR-ENG-INSTR-20261211-005": 2,
  "SHR-ENG-INSTR-20261211-006": 3,
  "SHR-ENG-INSTR-20261211-007": 2,
  "SHR-ENG-INSTR-20261211-008": 2,
  "SHR-ENG-INSTR-20261211-009": 3,
  "SHR-ENG-INSTR-20261211-010": 2,
  "SHR-ENG-INSTR-20261211-011": 2,
  "SHR-ENG-INSTR-20261211-012": 3,
  "SHR-ENG-INSTR-20261211-013": 3,
  "SHR-ENG-INSTR-20261211-014": 2,
  "SHR-ENG-INSTR-20261211-015": 2,
  "SHR-ENG-INSTR-20261211-016": 2,
  "SHR-ENG-INSTR-20261211-017": 3,
  "SHR-ENG-INSTR-20261211-018": 3,
  "SHR-ENG-INSTR-20261211-019": 2,
  "SHR-ENG-INSTR-20261211-020": 2,
  "SHR-ENG-INSTR-20261211-021": 2,
  "SHR-ENG-INSTR-20261211-022": 3,
  "SHR-ENG-INSTR-20261211-023": 2,
  "SHR-ENG-INSTR-20261211-024": 3,
  "SHR-ENG-INSTR-20261211-025": 3,
  "SHR-ENG-CHANGE-20261211-001": 3,
  "SHR-ENG-CHANGE-20261211-002": 3,
  "SHR-ENG-CHANGE-20261211-003": 2,
  "SHR-ENG-CHANGE-20261211-004": 2,
  "SHR-ENG-CHANGE-20261211-005": 2,
  "SHR-ENG-CHANGE-20261211-006": 3,
  "SHR-ENG-CHANGE-20261211-007": 2,
  "SHR-ENG-CHANGE-20261211-008": 2,
  "SHR-ENG-CHANGE-20261211-009": 3,
  "SHR-ENG-CHANGE-20261211-010": 2,
  "SHR-ENG-CHANGE-20261211-011": 3,
  "SHR-ENG-CHANGE-20261211-012": 2,
  "SHR-ENG-CHANGE-20261211-013": 3,
  "SHR-ENG-CHANGE-20261211-014": 3,
  "SHR-ENG-CHANGE-20261211-015": 3,
  "SHR-ENG-CHANGE-20261211-016": 2,
  "SHR-ENG-CHANGE-20261211-017": 2,
  "SHR-ENG-CHANGE-20261211-018": 2,
  "SHR-ENG-CHANGE-20261211-019": 3,
  "SHR-ENG-CHANGE-20261211-020": 2,
  "SHR-ENG-CHANGE-20261211-021": 2,
  "SHR-ENG-CHANGE-20261211-022": 3,
  "SHR-ENG-CHANGE-20261211-023": 3,
  "SHR-ENG-CHANGE-20261211-024": 2,
  "SHR-ENG-CHANGE-20261211-025": 3,
  "SHR-ENG-CHANGE-20261211-026": 2,
  "SHR-ENG-CHANGE-20261211-027": 2,
  "SHR-ENG-CHANGE-20261211-028": 3,
  "SHR-ENG-CHANGE-20261211-029": 3,
  "SHR-ENG-INFO-20261211-001": 3,
  "SHR-ENG-INFO-20261211-002": 2,
  "SHR-ENG-INFO-20261211-003": 3,
  "SHR-ENG-INFO-20261211-004": 2,
  "SHR-ENG-INFO-20261211-005": 3,
  "SHR-ENG-INFO-20261211-006": 2,
  "SHR-ENG-INFO-20261211-007": 3,
  "SHR-ENG-INFO-20261211-008": 2,
  "SHR-ENG-INFO-20261211-009": 2,
  "SHR-ENG-INFO-20261211-010": 3,
  "SHR-ENG-INFO-20261211-011": 3,
  "SHR-ENG-INFO-20261211-012": 3,
  "SHR-ENG-INFO-20261211-013": 2,
  "SHR-ENG-INFO-20261211-014": 3,
  "SHR-ENG-INFO-20261211-015": 2,
  "SHR-ENG-INFO-20261211-016": 3,
  "SHR-ENG-INFO-20261211-017": 2,
  "SHR-ENG-INFO-20261211-018": 3,
  "SHR-ENG-INFO-20261211-019": 3,
  "SHR-ENG-INFO-20261211-020": 3,
  "SHR-ENG-INFO-20261211-021": 2,
  "SHR-ENG-INFO-20261211-022": 3,
  "SHR-ENG-INFO-20261211-023": 3,
  "SHR-ENG-INFO-20261211-024": 2,
  "SHR-ENG-INFO-20261211-025": 3,
  "SHR-ENG-DATA-20261211-001": 3,
  "SHR-ENG-DATA-20261211-002": 3,
  "SHR-ENG-DATA-20261211-003": 2,
  "SHR-ENG-DATA-20261211-004": 2,
  "SHR-ENG-DATA-20261211-005": 2,
  "SHR-ENG-DATA-20261211-006": 3,
  "SHR-ENG-DATA-20261211-007": 3,
  "SHR-ENG-DATA-20261211-008": 3,
  "SHR-ENG-DATA-20261211-009": 3,
  "SHR-ENG-DATA-20261211-010": 3,
  "SHR-ENG-DATA-20261211-011": 2,
  "SHR-ENG-DATA-20261211-012": 2,
  "SHR-ENG-DATA-20261211-013": 3,
  "SHR-ENG-DATA-20261211-014": 3,
  "SHR-ENG-DATA-20261211-015": 3,
  "SHR-ENG-DATA-20261211-016": 2,
  "SHR-ENG-DATA-20261211-017": 2,
  "SHR-ENG-DATA-20261211-018": 3,
  "SHR-ENG-DATA-20261211-019": 3,
  "SHR-ENG-DATA-20261211-020": 3,
  "SHR-ENG-DATA-20261211-021": 3,
  "SHR-ENG-DATA-20261211-022": 3,
  "SHR-ENG-DATA-20261211-023": 2,
  "SHR-ENG-DATA-20261211-024": 2,
  "SHR-ENG-DATA-20261211-025": 3,
  "SHR-ENG-DATA-20261211-026": 3,
  "SHR-ENG-DATA-20261211-027": 3,
  "SHR-ENG-DATA-20261211-028": 3
});

function parsePublicCsv(csv) {
  const parsed=parsePublicRows(csv);
  const {header, rows}=parsed;
  const ids = new Set();
  return rows.map(cells => {
    if (cells.length !== header.length) throw Error("Bad public question row");
    // Header order has already been strictly validated by parsePublicRows.
    const q = {question_id:cells[0],subject:cells[2],grade:cells[3],unit_major:cells[4],unit_minor:cells[5],question_type:cells[6],question_text:cells[7],choice_a:cells[8],choice_b:cells[9],choice_c:cells[10],choice_d:cells[11],correct_answer:cells[12],explanation:cells[13],source_url:cells[14],priority:cells[15]};
    if (!q.question_id || ids.has(q.question_id) || !q.question_text || !q.subject || !q.grade || !q.unit_major || !q.unit_minor) throw Error("Bad public question");
    ids.add(q.question_id);
    const options = [q.choice_a,q.choice_b,q.choice_c,q.choice_d];
    const key = q.correct_answer.trim().toUpperCase();
    const at = ["A","B","C","D"].indexOf(key);
    const answer = at >= 0 ? options[at] : q.correct_answer;
    // Trim each choice once; retain the original strict uniqueness and answer checks.
    const a=options[0].trim(),b=options[1].trim(),c=options[2].trim(),d=options[3].trim(),correct=answer.trim();
    if (!a||!b||!c||!d||a===b||a===c||a===d||b===c||b===d||c===d||
        (correct!==a&&correct!==b&&correct!==c&&correct!==d)||!q.source_url.trim()||!q.explanation.trim()||q.question_type!=="4択") throw Error("Bad public answer or missing audit fields");
    // Grade ranges are valid in the publication schema. Do not infer a period from a range.
    const history = q.subject === "社会" && q.unit_major === "歴史";
    const rangeGrade = q.grade === "中1〜中3";
    const period = rangeGrade ? (["古代","中世","近現代"].includes(q.unit_minor) ? q.unit_minor : null) : (q.grade === "中1" ? "古代" : q.grade === "中2" ? "中世" : q.grade === "中3" ? "近現代" : null);
    const socialUnit = history ? (period === "古代" ? "SC-SOC-G1-ANC" : period === "中世" ? "SC-SOC-G2-MED" : period === "近現代" ? "SC-SOC-G3-MOD" : null) : null;
    if (history && !socialUnit && !rangeGrade) throw Error("Unmapped published history grade");
    const reviewedPriority = q.subject === "英語" && cells[1] === "v1.0" && Object.hasOwn(ENGLISH_READING_V1_PRIORITY, q.question_id)
      ? ENGLISH_READING_V1_PRIORITY[q.question_id] : null;
    return { id:q.question_id, subject:q.subject, grade:q.grade,
      unit:q.unit_major === "歴史" ? (period ? "歴史・" + period : "歴史") : q.unit_major,
      unit_id: socialUnit || undefined,
      field_name:q.unit_major, topic_name:q.unit_minor, q:q.question_text,
      answer, options, ex:q.explanation, priority: /^[123]$/.test(q.priority ?? "") ? Number(q.priority) : (reviewedPriority ?? scienceReviewedPriority(cells) ?? generatedReviewedPriority(cells)) };
  });
}
// Single isolate-local memo of an already validated, exact upstream body.
// Always fetch the current export before using it. No TTL, stale fallback, or shared storage.
let studyValidatedSnapshot=null;
function currentStudyQuestions(csv){
  if(csv.length>MAX_PUBLIC_CSV_CHARS){studyValidatedSnapshot=null;throw Error("Public data too large")}
  if(studyValidatedSnapshot?.csv===csv)return studyValidatedSnapshot.questions;
  studyValidatedSnapshot=null;
  const questions=parsePublicCsv(csv);
  studyValidatedSnapshot={csv,questions};
  return questions;
}
async function addPublishedQuestions(html, maxQuestions = Infinity) {
  const marker = "const SOCIAL = ", from = html.indexOf(marker);
  if (from < 0) return html;
  const begin = from + marker.length, end = html.indexOf(";", begin);
  if (end < 0) return html;
  const existing = JSON.parse(html.slice(begin,end));
  if (!Array.isArray(existing)) return html;
  const upstream = await fetch(PUBLIC_URL, { signal: AbortSignal.timeout(3500) });
  if (!upstream.ok) return html;
  const csv = await upstream.text();
  if (csv.length > MAX_PUBLIC_CSV_CHARS) return html;
  const incoming = parsePublicCsv(csv).slice(0, maxQuestions);
  if (!incoming.length) return html;
  const known = new Set(existing.map(x=>x.id));
  if (incoming.some(q=>known.has(q.id))) throw Error("Duplicate question ID");
  return html.slice(0,begin) + JSON.stringify([...existing,...incoming]).replace(/</g, "\\u003c").replace(/>/g, "\\u003e") + html.slice(end);
}



// Display-only snapshot of the 262 already public social questions; no private MASTER data.
// Original field_name/topic_name and question IDs remain unchanged for old links and history.
const SOCIAL_DISPLAY = {
  "SC-SOC-GEO-000015": [
    "世界と日本の姿",
    "地球儀と地図"
  ],
  "SC-SOC-GEO-000016": [
    "世界と日本の姿",
    "日本の位置と領域"
  ],
  "SC-SOC-GEO-000017": [
    "世界と日本の姿",
    "日本の位置と領域"
  ],
  "SC-SOC-GEO-000018": [
    "世界と日本の姿",
    "世界の姿"
  ],
  "SC-SOC-GEO-000019": [
    "世界と日本の姿",
    "地球儀と地図"
  ],
  "SC-SOC-GEO-000020": [
    "世界と日本の姿",
    "日本の位置と領域"
  ],
  "SC-SOC-HIS-000022": [
    "原始・古代",
    "飛鳥時代"
  ],
  "SC-SOC-HIS-000024": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-000027": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000029": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000031": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000036": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-GEO-000039": [
    "世界と日本の姿",
    "地球儀と地図"
  ],
  "SC-SOC-GEO-000041": [
    "日本の地域的特色",
    "自然環境"
  ],
  "SC-SOC-GEO-000042": [
    "世界と日本の姿",
    "日本の位置と領域"
  ],
  "SC-SOC-CIV-000045": [
    "民主政治",
    "地方自治"
  ],
  "SC-SOC-CIV-000048": [
    "国際社会",
    "国際連合"
  ],
  "SC-SOC-CIV-000049": [
    "国際社会",
    "国際連合"
  ],
  "SC-SOC-CIV-000050": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000051": [
    "経済と生活",
    "市場経済"
  ],
  "SC-SOC-CIV-000052": [
    "経済と生活",
    "市場経済"
  ],
  "SC-SOC-CIV-000053": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000054": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000055": [
    "国際社会",
    "国際連合"
  ],
  "SC-SOC-CIV-000057": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000059": [
    "国際社会",
    "国際連合"
  ],
  "SC-SOC-CIV-000061": [
    "国際社会",
    "国際社会の仕組み"
  ],
  "SC-SOC-CIV-000062": [
    "経済と生活",
    "市場経済"
  ],
  "SC-SOC-CIV-000063": [
    "経済と生活",
    "市場経済"
  ],
  "SC-SOC-GEO-000065": [
    "世界の気候と生活",
    "世界の気候"
  ],
  "SC-SOC-GEO-000066": [
    "世界の気候と生活",
    "世界の気候"
  ],
  "SC-SOC-HIS-000067": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000068": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000069": [
    "原始・古代",
    "旧石器時代"
  ],
  "SC-SOC-HIS-000070": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000071": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000072": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000073": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000074": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000075": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000076": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000077": [
    "原始・古代",
    "飛鳥時代"
  ],
  "SC-SOC-HIS-000078": [
    "原始・古代",
    "飛鳥時代"
  ],
  "SC-SOC-HIS-000080": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-000081": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-000082": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000083": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000084": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000085": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000087": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000088": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000089": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000090": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000091": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000092": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000094": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000095": [
    "中世",
    "戦国時代"
  ],
  "SC-SOC-HIS-000096": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000097": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000098": [
    "中世",
    "戦国時代"
  ],
  "SC-SOC-HIS-000099": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000100": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000101": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000102": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000103": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000104": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000105": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000106": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000107": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000108": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000109": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000110": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000111": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000112": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000113": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000114": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000115": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000116": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000117": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000118": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000119": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000120": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000121": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000122": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000123": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000124": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-HIS-000125": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-HIS-000126": [
    "二つの世界大戦",
    "世界恐慌と戦争への道"
  ],
  "SC-SOC-HIS-000127": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-HIS-000128": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-HIS-000129": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000130": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-000131": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-000132": [
    "原始・古代",
    "飛鳥時代"
  ],
  "SC-SOC-HIS-000133": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-000134": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-000135": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-000136": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000137": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000138": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000139": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000140": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000141": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000142": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000143": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000144": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000145": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000146": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000147": [
    "中世",
    "戦国時代"
  ],
  "SC-SOC-HIS-000148": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000149": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000152": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000153": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000154": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000155": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000156": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000157": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000158": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000159": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000160": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000161": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000162": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000163": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000164": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-HIS-000165": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-HIS-000166": [
    "二つの世界大戦",
    "日中戦争と第二次世界大戦"
  ],
  "SC-SOC-HIS-000167": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-HIS-000168": [
    "戦後・現代",
    "高度経済成長"
  ],
  "SC-SOC-HIS-000169": [
    "原始・古代",
    "旧石器時代"
  ],
  "SC-SOC-HIS-000170": [
    "原始・古代",
    "旧石器時代"
  ],
  "SC-SOC-HIS-000171": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000172": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000173": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000174": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000175": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000176": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000177": [
    "原始・古代",
    "飛鳥時代"
  ],
  "SC-SOC-HIS-000178": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-000179": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-000180": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000181": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000182": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000183": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000184": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000185": [
    "中世",
    "戦国時代"
  ],
  "SC-SOC-HIS-000186": [
    "中世",
    "戦国時代"
  ],
  "SC-SOC-HIS-000188": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000189": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000190": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000192": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000194": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000196": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000197": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-HIS-000198": [
    "二つの世界大戦",
    "世界恐慌と戦争への道"
  ],
  "SC-SOC-HIS-000199": [
    "二つの世界大戦",
    "世界恐慌と戦争への道"
  ],
  "SC-SOC-HIS-000200": [
    "二つの世界大戦",
    "日中戦争と第二次世界大戦"
  ],
  "SC-SOC-HIS-000201": [
    "二つの世界大戦",
    "日中戦争と第二次世界大戦"
  ],
  "SC-SOC-HIS-000202": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-HIS-000203": [
    "戦後・現代",
    "高度経済成長"
  ],
  "SC-SOC-GEO-000204": [
    "世界の気候と生活",
    "世界の気候"
  ],
  "SC-SOC-GEO-000205": [
    "世界の気候と生活",
    "世界の気候"
  ],
  "SC-SOC-GEO-000206": [
    "日本の地域的特色",
    "自然環境"
  ],
  "SC-SOC-GEO-000207": [
    "日本の地域的特色",
    "人口・都市"
  ],
  "SC-SOC-GEO-000208": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-CIV-000209": [
    "民主政治",
    "国会"
  ],
  "SC-SOC-CIV-000210": [
    "民主政治",
    "裁判所"
  ],
  "SC-SOC-CIV-000211": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000212": [
    "経済と生活",
    "市場経済"
  ],
  "SC-SOC-CIV-000213": [
    "国際社会",
    "国際連合"
  ],
  "SC-SOC-HIS-000214": [
    "原始・古代",
    "旧石器時代"
  ],
  "SC-SOC-HIS-000215": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000216": [
    "中世",
    "戦国時代"
  ],
  "SC-SOC-HIS-000217": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000218": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000220": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000221": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000223": [
    "原始・古代",
    "飛鳥時代"
  ],
  "SC-SOC-HIS-000224": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-000225": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-000226": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000227": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-000228": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-000230": [
    "近世",
    "安土桃山時代"
  ],
  "SC-SOC-HIS-000231": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000232": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000233": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000234": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000235": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000236": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000237": [
    "近代",
    "明治時代"
  ],
  "SC-SOC-HIS-000238": [
    "二つの世界大戦",
    "大正時代"
  ],
  "SC-SOC-HIS-000239": [
    "二つの世界大戦",
    "世界恐慌と戦争への道"
  ],
  "SC-SOC-HIS-000240": [
    "二つの世界大戦",
    "日中戦争と第二次世界大戦"
  ],
  "SC-SOC-HIS-000241": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-HIS-000242": [
    "戦後・現代",
    "高度経済成長"
  ],
  "SC-SOC-GEO-000243": [
    "世界の気候と生活",
    "世界の気候"
  ],
  "SC-SOC-GEO-000244": [
    "世界と日本の姿",
    "地理の基礎"
  ],
  "SC-SOC-GEO-000245": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-GEO-000246": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-GEO-000247": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-GEO-000248": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-GEO-000249": [
    "日本の地域的特色",
    "自然環境"
  ],
  "SC-SOC-GEO-000250": [
    "日本の地域的特色",
    "自然環境"
  ],
  "SC-SOC-GEO-000251": [
    "世界の気候と生活",
    "世界の気候"
  ],
  "SC-SOC-GEO-000252": [
    "世界の諸地域",
    "人口と社会"
  ],
  "SC-SOC-CIV-000253": [
    "民主政治",
    "国会"
  ],
  "SC-SOC-CIV-000254": [
    "民主政治",
    "内閣"
  ],
  "SC-SOC-CIV-000255": [
    "民主政治",
    "地方自治"
  ],
  "SC-SOC-CIV-000256": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000257": [
    "経済と生活",
    "金融と経済"
  ],
  "SC-SOC-CIV-000258": [
    "経済と生活",
    "金融と経済"
  ],
  "SC-SOC-CIV-000259": [
    "国際社会",
    "国際連合"
  ],
  "SC-SOC-CIV-000260": [
    "持続可能な社会",
    "地球規模の課題"
  ],
  "SC-SOC-CIV-000261": [
    "経済と生活",
    "社会保障と労働"
  ],
  "SC-SOC-CIV-000262": [
    "民主政治",
    "裁判所"
  ],
  "SC-SOC-HIS-000263": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000264": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-GEO-000266": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-CIV-000267": [
    "経済と生活",
    "社会保障と労働"
  ],
  "SC-SOC-CIV-000268": [
    "民主政治",
    "地方自治"
  ],
  "SC-SOC-HIS-000272": [
    "原始・古代",
    "縄文時代"
  ],
  "SC-SOC-HIS-000274": [
    "原始・古代",
    "原始・古代のまとめ"
  ],
  "SC-SOC-HIS-000275": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000279": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000283": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000284": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000288": [
    "二つの世界大戦",
    "世界恐慌と戦争への道"
  ],
  "SC-SOC-HIS-000289": [
    "二つの世界大戦",
    "日中戦争と第二次世界大戦"
  ],
  "SC-SOC-HIS-000290": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000291": [
    "近代",
    "幕末・開国"
  ],
  "SC-SOC-HIS-000292": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-HIS-000293": [
    "戦後・現代",
    "戦後の日本"
  ],
  "SC-SOC-GEO-000294": [
    "日本の地域的特色",
    "人口・都市"
  ],
  "SC-SOC-GEO-000295": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-GEO-000296": [
    "世界の諸地域",
    "世界の産業と貿易"
  ],
  "SC-SOC-GEO-000298": [
    "日本の地域的特色",
    "産業"
  ],
  "SC-SOC-CIV-000299": [
    "民主政治",
    "国会"
  ],
  "SC-SOC-CIV-000300": [
    "民主政治",
    "内閣"
  ],
  "SC-SOC-CIV-000301": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "SC-SOC-CIV-000302": [
    "経済と生活",
    "金融と経済"
  ],
  "SC-SOC-CIV-000303": [
    "経済と生活",
    "金融と経済"
  ],
  "SC-SOC-CIV-000304": [
    "国際社会",
    "国際協力"
  ],
  "SC-SOC-CIV-000305": [
    "国際社会",
    "国際協力"
  ],
  "SC-SOC-CIV-000306": [
    "民主政治",
    "地方自治"
  ],
  "SC-SOC-CIV-000307": [
    "経済と生活",
    "社会保障と労働"
  ],
  "SC-SOC-CIV-000308": [
    "民主政治",
    "裁判所"
  ],
  "SC-SOC-HIS-000309": [
    "原始・古代",
    "旧石器時代"
  ],
  "SC-SOC-HIS-000310": [
    "原始・古代",
    "旧石器時代"
  ],
  "SC-SOC-HIS-000314": [
    "原始・古代",
    "弥生時代"
  ],
  "SC-SOC-HIS-000315": [
    "原始・古代",
    "古墳時代"
  ],
  "SC-SOC-HIS-000319": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000320": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000321": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-000322": [
    "近世",
    "江戸時代"
  ],
  "SC-SOC-HIS-GAP10-000002": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-GAP10-000003": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "SC-SOC-HIS-GAP10-000006": [
    "原始・古代",
    "平安時代"
  ],
  "SC-SOC-HIS-GAP10-000008": [
    "中世",
    "鎌倉時代"
  ],
  "SC-SOC-HIS-GAP10-000010": [
    "中世",
    "室町時代"
  ],
  "SC-SOC-HIS-GAP10-000001": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-GAP10-000004": [
    "原始・古代",
    "奈良時代"
  ],
  "SC-SOC-HIS-GAP10-000005": [
    "原始・古代",
    "平安時代"
  ]
};
const SOCIAL_CHAPTER_ORDER = {"地理":["世界と日本の姿","世界の気候と生活","世界の諸地域","日本の地域的特色","日本の諸地域","地域調査"],"歴史":["原始・古代","中世","近世","近代","二つの世界大戦","戦後・現代"],"公民":["現代社会","日本国憲法と人権","民主政治","経済と生活","国際社会","持続可能な社会"]};
// Only explicitly verified published video URLs may be registered here. None verified yet.
const PUBLISHED_EXPLANATIONS = Object.freeze({});
// Exact explicit units only. Never infer broad periods, regions or concepts from keywords.
// ID-specific reviewed mapping always takes precedence; unknown items remain visible in the review bucket.
const SOCIAL_EXACT_UNIT = Object.freeze({
  "地理 / 人口・都市": ["日本の地域的特色","人口・都市"],
  "公民 / 国民生活と財政": ["経済と生活","財政と租税"],
  "公民 / 社会保障と労働": ["経済と生活","社会保障と労働"],
  "公民 / 国際協力": ["国際社会","国際協力"],
  "公民 / 国際社会の仕組み": ["国際社会","国際社会の仕組み"],
  "公民 / 地球規模の課題": ["持続可能な社会","地球規模の課題"],
  "地理 / 自然環境": ["日本の地域的特色","自然環境"],
  "地理 / 産業": ["日本の地域的特色","産業"],
  "地理 / 中国・四国地方": ["日本の諸地域","中国・四国地方"],
  "歴史 / ヨーロッパの変化と大航海時代": ["近世","ヨーロッパの変化と大航海時代"],
  "地理 / 地図・縮尺": ["世界と日本の姿","地球儀と地図"],
  "地理 / 日本の位置と領域": ["世界と日本の姿","日本の位置と領域"],
  "地理 / 世界の姿": ["世界と日本の姿","世界の姿"],
  "地理 / 世界の気候": ["世界の気候と生活","世界の気候"],
  "地理 / アジア州": ["世界の諸地域","アジア"],
  "地理 / ヨーロッパ州": ["世界の諸地域","ヨーロッパ"],
  "地理 / 北海道地方": ["日本の諸地域","北海道"],
  "地理 / アフリカ州": ["世界の諸地域","アフリカ"],
  "歴史 / 宗教の成立と交流（古代）": ["原始・古代","宗教の成立と交流"],
  "歴史 / 宗教の成立と交流（中世）": ["中世","宗教の成立と交流"],
  "歴史 / 戦後世界と日本": ["戦後・現代","戦後世界と日本"],
  "歴史 / 欧米の近代化": ["近代","欧米の近代化"],
  "歴史 / 古代文明と交流": ["原始・古代", "古代文明と交流"],
  "歴史 / 旧石器時代": [
    "原始・古代",
    "旧石器時代"
  ],
  "歴史 / 縄文時代": [
    "原始・古代",
    "縄文時代"
  ],
  "歴史 / 弥生時代": [
    "原始・古代",
    "弥生時代"
  ],
  "歴史 / 古墳時代": [
    "原始・古代",
    "古墳時代"
  ],
  "歴史 / 飛鳥時代": [
    "原始・古代",
    "飛鳥時代"
  ],
  "歴史 / 奈良時代": [
    "原始・古代",
    "奈良時代"
  ],
  "歴史 / 平安時代": [
    "原始・古代",
    "平安時代"
  ],
  "歴史 / 律令国家の成立と大陸交流": ["原始・古代","律令国家の成立と大陸交流"],
  "歴史 / 飛鳥〜奈良時代": [
    "原始・古代",
    "律令国家の成立と大陸交流"
  ],
  "歴史 / 鎌倉時代": [
    "中世",
    "鎌倉時代"
  ],
  "歴史 / 室町時代": [
    "中世",
    "室町時代"
  ],
  "歴史 / 戦国時代": [
    "中世",
    "戦国時代"
  ],
  "歴史 / 安土桃山時代": [
    "近世",
    "安土桃山時代"
  ],
  "歴史 / 江戸時代": [
    "近世",
    "江戸時代"
  ],
  "歴史 / 幕末・開国": [
    "近代",
    "幕末・開国"
  ],
  "歴史 / 明治時代": [
    "近代",
    "明治時代"
  ],
  "歴史 / 大正時代": [
    "二つの世界大戦",
    "大正時代"
  ],
  "歴史 / 世界恐慌と戦争への道": ["二つの世界大戦","世界恐慌と戦争への道"],
  "歴史 / 日中戦争と第二次世界大戦": ["二つの世界大戦","日中戦争と第二次世界大戦"],
  "歴史 / 昭和戦前": [
    "二つの世界大戦",
    "世界恐慌と戦争への道"
  ],
  "歴史 / 昭和戦前・戦中": [
    "二つの世界大戦",
    "日中戦争と第二次世界大戦"
  ],
  "歴史 / 戦後の日本": [
    "戦後・現代",
    "戦後の日本"
  ],
  "歴史 / 高度経済成長": [
    "戦後・現代",
    "高度経済成長"
  ],
  "地理 / 北海道": [
    "日本の諸地域",
    "北海道"
  ],
  "地理 / 東北地方": [
    "日本の諸地域",
    "東北地方"
  ],
  "地理 / 関東地方": [
    "日本の諸地域",
    "関東地方"
  ],
  "地理 / 中部地方": [
    "日本の諸地域",
    "中部地方"
  ],
  "地理 / 近畿地方": [
    "日本の諸地域",
    "近畿地方"
  ],
  "地理 / 中国地方": [
    "日本の諸地域",
    "中国・四国地方"
  ],
  "地理 / 四国地方": [
    "日本の諸地域",
    "中国・四国地方"
  ],
  "地理 / 九州地方": [
    "日本の諸地域",
    "九州地方"
  ],
  "地理 / 沖縄地方": [
    "日本の諸地域",
    "九州地方"
  ],
  "地理 / アジア": [
    "世界の諸地域",
    "アジア"
  ],
  "地理 / ヨーロッパ": [
    "世界の諸地域",
    "ヨーロッパ"
  ],
  "地理 / アフリカ": [
    "世界の諸地域",
    "アフリカ"
  ],
  "地理 / 北アメリカ": [
    "世界の諸地域",
    "北アメリカ"
  ],
  "地理 / 南アメリカ": [
    "世界の諸地域",
    "南アメリカ"
  ],
  "地理 / オセアニア": [
    "世界の諸地域",
    "オセアニア"
  ],
  "公民 / 国会": [
    "民主政治",
    "国会"
  ],
  "公民 / 内閣": [
    "民主政治",
    "内閣"
  ],
  "公民 / 裁判所": [
    "民主政治",
    "裁判所"
  ],
  "公民 / 地方自治": [
    "民主政治",
    "地方自治"
  ],
  "公民 / 基本的人権": [
    "日本国憲法と人権",
    "基本的人権"
  ],
  "公民 / 市場経済": [
    "経済と生活",
    "市場経済"
  ],
  "公民 / 金融と経済": [
    "経済と生活",
    "金融と経済"
  ],
  "公民 / 国際連合": [
    "国際社会",
    "国際連合"
  ],
  "地理 / 人口と社会": ["世界の諸地域","人口と社会"],
  "地理 / 世界の産業と貿易": ["世界の諸地域","世界の産業と貿易"],
  "地理 / 自然災害・防災": ["日本の地域的特色","自然災害・防災"],
  "公民 / 憲法の基本原則": ["日本国憲法と人権","憲法の基本原則"],
  "公民 / 三権分立": ["民主政治","三権分立"],
  "歴史 / 原始・古代のまとめ": ["原始・古代","原始・古代のまとめ"]
});
// Reviewed display corrections, limited to already published IDs.
const SOCIAL_DISPLAY_CORRECTIONS = Object.freeze({"SC-SOC-GEO-GAP16-000024":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000025":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000026":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000027":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000028":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000029":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000030":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000031":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000032":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000033":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000034":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000035":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000036":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000037":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000038":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000039":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000040":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000041":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000042":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000043":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000044":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP16-000045":["日本の地域的特色","人口・都市"],"SC-SOC-CIV-GAP15-000054":["民主政治","地方自治"],"SC-SOC-CIV-GAP15-000055":["民主政治","地方自治"],"SC-SOC-CIV-GAP15-000056":["民主政治","地方自治"],"SC-SOC-HIS-EXT-000019":["近世","ヨーロッパの変化と大航海時代"],"SC-SOC-HIS-EXT-000020":["近世","ヨーロッパの変化と大航海時代"],"SC-SOC-HIS-EXT-000021":["近世","ヨーロッパの変化と大航海時代"],"SC-SOC-HIS-EXT-000022":["近世","ヨーロッパの変化と大航海時代"],"SC-SOC-HIS-EXT-000023":["近世","ヨーロッパの変化と大航海時代"],"SC-SOC-HIS-EXT-000024":["近世","ヨーロッパの変化と大航海時代"],"SC-SOC-GEO-000038":["世界と日本の姿","地球儀と地図"],"SC-SOC-CIV-000323":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000324":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000325":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000327":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-GAP15-000002":["日本国憲法と人権","憲法の基本原則"],"SC-SOC-CIV-GAP15-000007":["民主政治","国会"],"SC-SOC-CIV-GAP15-000012":["民主政治","内閣"],"SC-SOC-GEO-GAP13-000003":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP13-000014":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP13-000016":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP13-000017":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP13-000019":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP13-000007":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-GAP13-000008":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-GAP13-000009":["世界の諸地域","アフリカ"],"SC-SOC-GEO-GAP13-000010":["世界の諸地域","南アメリカ"],"SC-SOC-GAP49-000012":["日本の諸地域","中国・四国地方"],"SC-SOC-GAP49-000014":["日本の諸地域","中国・四国地方"],"SC-SOC-GAP49-000016":["日本の諸地域","九州地方"],"SC-SOC-GEO-000303":["日本の諸地域","関東地方"],"SC-SOC-GEO-000308":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP5-000003":["日本の諸地域","関東地方"],"SC-SOC-GEO-GAP18-000058":["日本の諸地域","近畿地方"],"SC-SOC-GEO-GAP18-000039":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000040":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000041":["日本の諸地域","関東地方"],"SC-SOC-GEO-GAP18-000042":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP18-000043":["日本の諸地域","東北地方"],"SC-SOC-GEO-GAP18-000044":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP18-000045":["日本の諸地域","近畿地方"],"SC-SOC-GEO-GAP18-000046":["日本の諸地域","中部地方"],"SC-SOC-GEO-GAP5-000005":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP5-000008":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP14-000054":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP14-000055":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP14-000060":["日本の地域的特色","産業"],"SC-SOC-GAP49-000005":["日本の諸地域","関東地方"],"SC-SOC-GAP49-000015":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP5-000006":["日本の地域的特色","産業"],"SC-SOC-CIV-000011":["民主政治","国会"],"SC-SOC-CIV-000013":["民主政治","内閣"],"SC-SOC-CIV-GAP7-000001":["民主政治","三権分立"],"SC-SOC-CIV-GAP13-000003":["民主政治","国会"],"SC-SOC-CIV-GAP15-000005":["民主政治","国会"],"SC-SOC-CIV-GAP15-000006":["民主政治","国会"],"SC-SOC-CIV-GAP15-000009":["民主政治","裁判所"],"SC-SOC-CIV-GAP15-000010":["民主政治","国会"],"SC-SOC-CIV-GAP13-000001":["日本国憲法と人権","憲法の基本原則"],"SC-SOC-CIV-GAP13-000014":["経済と生活","社会保障と労働"],"SC-SOC-CIV-GAP13-000015":["経済と生活","社会保障と労働"],"SC-SOC-CIV-GAP15-000015":["日本国憲法と人権","憲法の基本原則"],"SC-SOC-CIV-GAP17-000004":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-GAP17-000005":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-GAP15-000028":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP15-000032":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP15-000033":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP15-000034":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP15-000038":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP17-000007":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP17-000008":["経済と生活","市場経済"],"SC-SOC-CIV-GAP17-000009":["経済と生活","金融と経済"],"SC-SOC-GEO-GAP13-000012":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP13-000015":["日本の諸地域","関東地方"],"SC-SOC-GAP49-000006":["日本の諸地域","中国・四国地方"],"SC-SOC-GAP49-000009":["日本の諸地域","中国・四国地方"],"SC-SOC-GAP49-000010":["日本の諸地域","中国・四国地方"],"SC-SOC-CIV-000321":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000329":["国際社会","国際連合"],"SC-SOC-CIV-000330":["国際社会","国際連合"],"SC-SOC-CIV-000331":["国際社会","国際連合"],"SC-SOC-CIV-000337":["経済と生活","財政と租税"],"SC-SOC-CIV-000338":["経済と生活","市場経済"],"SC-SOC-CIV-000334":["国際社会","国際連合"],"SC-SOC-CIV-GAP15-000049":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP15-000050":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP15-000051":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP15-000052":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP17-000012":["国際社会","国際連合"],"SC-SOC-CIV-GAP13-000010":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP13-000018":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP15-000035":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP15-000042":["国際社会","国際社会の仕組み"],"SC-SOC-GEO-GAP18-000032":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000033":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP18-000038":["日本の地域的特色","自然環境"],"SC-SOC-GAP49-000022":["経済と生活","社会保障と労働"],"SC-SOC-CIV-GAP13-000006":["民主政治","地方自治"],"SC-SOC-CIV-GAP13-000007":["民主政治","地方自治"],"SC-SOC-CIV-GAP13-000008":["民主政治","地方自治"],"SC-SOC-CIV-GAP15-000014":["民主政治","地方自治"],"SC-SOC-CIV-GAP15-000040":["経済と生活","社会保障と労働"],"SC-SOC-GEO-GAP18-000029":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000030":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000034":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP18-000036":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000037":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000051":["日本の諸地域","東北地方"],"SC-SOC-GAP49-000023":["経済と生活","社会保障と労働"],"SC-SOC-GAP49-000025":["民主政治","地方自治"],"SC-SOC-CIV-GAP15-000039":["経済と生活","社会保障と労働"],"SC-SOC-CIV-GAP17-000014":["持続可能な社会","地球規模の課題"],"SC-SOC-GEO-GAP18-000052":["日本の諸地域","中部地方"],"SC-SOC-GEO-GAP18-000053":["日本の諸地域","近畿地方"],"SC-SOC-GEO-GAP18-000055":["日本の諸地域","中部地方"],"SC-SOC-CIV-000335":["国際社会","国際連合"],"SC-SOC-CIV-GAP15-000029":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP15-000031":["経済と生活","市場経済"],"SC-SOC-GEO-GAP18-000060":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP18-000061":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP18-000062":["日本の地域的特色","自然災害・防災"],"SC-SOC-GAP49-000007":["日本の諸地域","中国・四国地方"],"SC-SOC-GAP49-000011":["日本の諸地域","中国・四国地方"],"SC-SOC-ORIGIN51-00009":["原始・古代","弥生時代"],"SC-SOC-ORIGIN51-00010":["原始・古代","弥生時代"],"SC-SOC-ORIGIN51-00011":["原始・古代","弥生時代"],"SC-SOC-HIS-000325":["原始・古代","旧石器時代"],"SC-SOC-HIS-000326":["原始・古代","旧石器時代"],"SC-SOC-GEO-000299":["世界と日本の姿","日本の位置と領域"],"SHR-HS-HIS-20261126-004":["原始・古代","縄文時代"],"SHR-HS-HIS-20261126-001":["原始・古代","旧石器時代"],"SHR-HS-HIS-20261126-002":["原始・古代","旧石器時代"],"SC-SOC-HIS-000352":["原始・古代","平安時代"],"SC-SOC-HIS-GAP17-000008":["原始・古代","平安時代"],"SC-SOC-HIS-GAP17-000009":["原始・古代","平安時代"],"SC-SOC-HIS-GAP17-000010":["原始・古代","平安時代"],"SC-SOC-HIS-GAP17-000012":["原始・古代","平安時代"],"SC-SOC-GAP50-000018":["原始・古代","平安時代"],"SC-SOC-GAP50-000022":["原始・古代","平安時代"],"SC-SOC-HIS-000334":["原始・古代","弥生時代"],"SC-SOC-HIS-000345":["原始・古代","飛鳥時代"],"SC-SOC-HIS-000348":["原始・古代","奈良時代"],"SC-SOC-HIS-000351":["原始・古代","平安時代"],"SC-SOC-HIS-000353":["原始・古代","平安時代"],"SC-SOC-HIS-000394":["二つの世界大戦","日中戦争と第二次世界大戦"],"SC-SOC-HIS-EXT-000025":["近代","欧米の近代化"],"SC-SOC-HIS-EXT-000026":["近代","欧米の近代化"],"SC-SOC-HIS-EXT-000027":["近代","欧米の近代化"],"SC-SOC-HIS-EXT-000028":["近代","欧米の近代化"],"SC-SOC-HIS-EXT-000029":["近代","欧米の近代化"],"SC-SOC-HIS-EXT-000057":["二つの世界大戦","世界恐慌と戦争への道"],"SC-SOC-HIS-EXT-000058":["二つの世界大戦","世界恐慌と戦争への道"],"SC-SOC-HIS-EXT-000059":["二つの世界大戦","日中戦争と第二次世界大戦"],"SC-SOC-HIS-EXT-000060":["二つの世界大戦","日中戦争と第二次世界大戦"],"SC-SOC-HIS-LEVEL-000011":["二つの世界大戦","世界恐慌と戦争への道"],"SC-SOC-HIS-DEEP-000024":["二つの世界大戦","日中戦争と第二次世界大戦"],"SC-SOC-HIS-DEEP-000026":["戦後・現代","戦後の日本"],"SC-SOC-HIS-DEEP-000028":["戦後・現代","戦後の日本"],"SC-SOC-HIS-DEEP-000030":["戦後・現代","戦後世界と日本"],"SHR-HS-HIS-20261129-SHO-001":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-002":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-003":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-004":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-005":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-006":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-007":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-008":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-009":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-010":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-011":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-012":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-013":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-014":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-015":["二つの世界大戦","世界恐慌と戦争への道"],"SHR-HS-HIS-20261129-SHO-016":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-017":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-018":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-019":["二つの世界大戦","日中戦争と第二次世界大戦"],"SHR-HS-HIS-20261129-SHO-020":["二つの世界大戦","世界恐慌と戦争への道"],"SC-SOC-HIS-EXT-000062":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-EXT-000064":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-EXT-000065":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-EXT-000069":["戦後・現代","戦後の日本"],"SC-SOC-HIS-EXT-000071":["戦後・現代","戦後の日本"],"SC-SOC-HIS-EXT-000072":["戦後・現代","戦後の日本"],"SC-SOC-HIS-EXT-000073":["戦後・現代","戦後の日本"],"SC-SOC-HIS-EXT-000074":["戦後・現代","戦後の日本"],"SC-SOC-HIS-EXT-000075":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-EXT-000076":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-EXT-000077":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-EXT-000078":["戦後・現代","戦後世界と日本"],"SC-SOC-HIS-DEEP-000012":["近世","江戸時代"],"SC-SOC-HIS-000372":["近世","江戸時代"],"SC-SOC-HIS-000374":["近世","江戸時代"],"SC-SOC-HIS-000375":["近世","江戸時代"],"SC-SOC-HIS-000386":["二つの世界大戦","大正時代"],"SC-SOC-HIS-000333":["原始・古代","弥生時代"],"SC-SOC-HIS-000368":["近世","江戸時代"],"SC-SOC-HIS-000389":["二つの世界大戦","大正時代"],"SC-SOC-HIS-EXT-000001":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000002":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000003":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000004":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000005":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000006":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000007":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000008":["原始・古代","古代文明と交流"],"SC-SOC-HIS-EXT-000009":["原始・古代","宗教の成立と交流"],"SC-SOC-HIS-EXT-000010":["原始・古代","宗教の成立と交流"],"SC-SOC-HIS-EXT-000011":["中世","宗教の成立と交流"],"SC-SOC-HIS-EXT-000012":["中世","宗教の成立と交流"],"SC-SOC-HIS-EXT-000013":["原始・古代","古代文明と交流"],"SC-SOC-GEO-GAP6-000006":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP14-000015":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP14-000016":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP14-000017":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP14-000018":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP14-000019":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP14-000020":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP13-000002":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP13-000001":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP13-000004":["世界と日本の姿","地球儀と地図"],"SC-SOC-GEO-GAP17-000004":["日本の諸地域","北海道"],"SC-SOC-GEO-GAP18-000027":["日本の諸地域","北海道"],"SC-SOC-GEO-GAP18-000028":["日本の諸地域","北海道"],"SC-SOC-GAP49-000001":["日本の諸地域","関東地方"],"SC-SOC-GAP49-000002":["日本の諸地域","関東地方"],"SC-SOC-GAP49-000003":["日本の諸地域","関東地方"],"SC-SOC-GAP49-000004":["日本の諸地域","関東地方"],"SC-SOC-GAP49-000017":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP18-000047":["日本の諸地域","東北地方"],"SC-SOC-GEO-GAP6-000005":["日本の諸地域","東北地方"],"SC-SOC-GAP49-000018":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP18-000054":["日本の諸地域","九州地方"],"SC-SOC-GEO-GAP18-000049":["日本の諸地域","九州地方"],"SC-SOC-GAP49-000008":["日本の諸地域","中国・四国地方"],"SC-SOC-GAP49-000013":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP5-000004":["日本の諸地域","中部地方"],"SC-SOC-GEO-GAP17-000007":["世界の諸地域","アジア"],"SC-SOC-GEO-GAP17-000006":["世界の諸地域","アジア"],"SC-SOC-GEO-GAP18-000006":["世界の諸地域","アジア"],"SC-SOC-GEO-GAP18-000001":["世界の諸地域","アジア"],"SC-SOC-GEO-000307":["世界の諸地域","ヨーロッパ"],"SC-SOC-GEO-GAP18-000007":["世界の諸地域","ヨーロッパ"],"SC-SOC-GEO-GAP17-000008":["世界の諸地域","ヨーロッパ"],"SC-SOC-GEO-GAP18-000002":["世界の諸地域","アフリカ"],"SC-SOC-GEO-GAP18-000003":["世界の諸地域","アフリカ"],"SC-SOC-GEO-GAP18-000004":["世界の諸地域","南アメリカ"],"SC-SOC-GEO-GAP17-000009":["世界の諸地域","南アメリカ"],"SC-SOC-GEO-GAP18-000005":["世界の諸地域","北アメリカ"],"SC-SOC-GEO-GAP13-000011":["世界の諸地域","オセアニア"],"SC-SOC-GEO-GAP17-000010":["世界の諸地域","オセアニア"],"SC-SOC-GEO-GAP18-000008":["世界の諸地域","オセアニア"],"SC-SOC-CIV-GAP17-000003":["民主政治","地方自治"],"SC-SOC-CIV-GAP18-000004":["民主政治","地方自治"],"SC-SOC-CIV-GAP15-000013":["民主政治","地方自治"],"SC-SOC-CIV-000317":["民主政治","地方自治"],"SC-SOC-GAP49-000024":["民主政治","地方自治"],"SC-SOC-CIV-000012":["民主政治","国会"],"SC-SOC-CIV-GAP15-000011":["民主政治","国会"],"SC-SOC-CIV-GAP13-000002":["民主政治","国会"],"SC-SOC-CIV-GAP18-000003":["民主政治","国会"],"SC-SOC-CIV-GAP15-000001":["民主政治","国会"],"SC-SOC-CIV-000309":["民主政治","国会"],"SC-SOC-CIV-000043":["民主政治","国会"],"SC-SOC-CIV-GAP18-000001":["民主政治","国会"],"SC-SOC-CIV-GAP17-000001":["民主政治","内閣"],"SC-SOC-CIV-000310":["民主政治","内閣"],"SC-SOC-CIV-GAP18-000002":["民主政治","内閣"],"SC-SOC-CIV-000044":["民主政治","内閣"],"SC-SOC-CIV-GAP15-000004":["民主政治","内閣"],"SC-SOC-CIV-000014":["民主政治","裁判所"],"SC-SOC-CIV-000328":["民主政治","裁判所"],"SC-SOC-CIV-GAP18-000009":["民主政治","裁判所"],"SC-SOC-CIV-GAP13-000005":["民主政治","裁判所"],"SC-SOC-CIV-000318":["民主政治","裁判所"],"SC-SOC-CIV-GAP7-000002":["民主政治","裁判所"],"SC-SOC-CIV-GAP7-000004":["国際社会","国際連合"],"SC-SOC-CIV-000315":["国際社会","国際連合"],"SC-SOC-CIV-GAP17-000010":["国際社会","国際連合"],"SC-SOC-CIV-GAP17-000011":["国際社会","国際連合"],"SC-SOC-CIV-000060":["国際社会","国際連合"],"SC-SOC-CIV-GAP18-000010":["国際社会","国際連合"],"SC-SOC-CIV-GAP15-000043":["国際社会","国際連合"],"SC-SOC-CIV-000332":["国際社会","国際協力"],"SC-SOC-CIV-GAP15-000047":["国際社会","国際協力"],"SC-SOC-CIV-GAP18-000012":["国際社会","国際協力"],"SC-SOC-CIV-GAP17-000006":["経済と生活","市場経済"],"SC-SOC-CIV-GAP7-000003":["経済と生活","市場経済"],"SC-SOC-CIV-000336":["経済と生活","市場経済"],"SC-SOC-CIV-000313":["経済と生活","市場経済"],"SC-SOC-CIV-000046":["経済と生活","市場経済"],"SC-SOC-CIV-GAP13-000013":["経済と生活","市場経済"],"SC-SOC-CIV-GAP15-000037":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP13-000009":["経済と生活","財政と租税"],"SC-SOC-CIV-GAP18-000005":["経済と生活","金融と経済"],"SC-SOC-CIV-000047":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP13-000012":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP15-000003":["日本国憲法と人権","憲法の基本原則"],"SC-SOC-CIV-000058":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000311":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000322":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000320":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-GAP18-000008":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-GAP13-000017":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000326":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-000056":["日本国憲法と人権","基本的人権"],"SC-SOC-GAP49-000021":["経済と生活","社会保障と労働"],"SC-SOC-CIV-GAP13-000016":["経済と生活","社会保障と労働"],"SC-SOC-CIV-GAP15-000036":["経済と生活","社会保障と労働"],"SC-SOC-GEO-000310":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP6-000003":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP17-000003":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP14-000052":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000031":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP14-000051":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP14-000053":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP17-000001":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP17-000002":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP6-000007":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP6-000008":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP6-000001":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP13-000018":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP6-000004":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-GAP6-000002":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-GAP13-000006":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-000306":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-GAP13-000005":["世界の気候と生活","世界の気候"],"SC-SOC-GEO-000064":["世界と日本の姿","世界の姿"],"SC-SOC-GEO-GAP18-000035":["世界と日本の姿","日本の位置と領域"],"SC-SOC-GEO-GAP5-000007":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-000305":["日本の地域的特色","人口・都市"],"SC-SOC-GEO-GAP14-000001":["世界の諸地域","人口と社会"],"SC-SOC-GEO-GAP16-000023":["世界の諸地域","人口と社会"],"SC-SOC-GEO-GAP14-000048":["世界の諸地域","人口と社会"],"SC-SOC-GEO-GAP14-000002":["世界の諸地域","人口と社会"],"SC-SOC-GEO-GAP14-000003":["世界の諸地域","人口と社会"],"SC-SOC-GEO-GAP14-000004":["世界の諸地域","人口と社会"],"SC-SOC-GEO-GAP16-000022":["世界の諸地域","人口と社会"],"SC-SOC-GEO-000297":["世界の諸地域","人口と社会"],"SC-SOC-GEO-000304":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-000311":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-GAP14-000036":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-GAP14-000037":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-GAP14-000038":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-GAP14-000039":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-GAP14-000040":["世界の諸地域","世界の産業と貿易"],"SC-SOC-GEO-000309":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP14-000059":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP14-000056":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP14-000058":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP14-000057":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-000301":["日本の地域的特色","自然災害・防災"],"SC-SOC-GEO-GAP17-000005":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP14-000062":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP14-000063":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP14-000029":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP14-000030":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP14-000031":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP14-000032":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP18-000048":["日本の地域的特色","産業"],"SC-SOC-GEO-000302":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP13-000013":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP5-000001":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP5-000002":["日本の地域的特色","産業"],"SC-SOC-GEO-GAP18-000059":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP18-000057":["日本の諸地域","中部地方"],"SC-SOC-GEO-000040":["日本の諸地域","中部地方"],"SC-SOC-GEO-GAP18-000056":["日本の諸地域","関東地方"],"SC-SOC-GEO-GAP14-000050":["世界の諸地域","ヨーロッパ"],"SC-SOC-CIV-GAP13-000004":["民主政治","三権分立"],"SC-SOC-CIV-GAP17-000002":["民主政治","三権分立"],"SC-SOC-CIV-GAP15-000008":["日本国憲法と人権","憲法の基本原則"],"SC-SOC-CIV-GAP15-000048":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-000333":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP15-000046":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP17-000013":["持続可能な社会","地球規模の課題"],"SC-SOC-CIV-GAP15-000053":["日本国憲法と人権","基本的人権"],"SC-SOC-CIV-GAP15-000044":["国際社会","国際協力"],"SC-SOC-CIV-GAP15-000045":["国際社会","国際協力"],"SC-SOC-CIV-GAP18-000011":["国際社会","国際社会の仕組み"],"SC-SOC-CIV-000319":["経済と生活","市場経済"],"SC-SOC-CIV-GAP18-000006":["経済と生活","市場経済"],"SC-SOC-CIV-GAP18-000007":["経済と生活","市場経済"],"SC-SOC-CIV-GAP13-000011":["経済と生活","金融と経済"],"SC-SOC-CIV-GAP15-000030":["経済と生活","金融と経済"],"SC-SOC-GEO-GAP16-000007":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP16-000006":["日本の諸地域","中国・四国地方"],"SC-SOC-GEO-GAP16-000009":["日本の諸地域","九州地方"],"SC-SOC-GEO-000244":["世界の諸地域","人口と社会"]});
// Editorial learning priority, not measured past-exam frequency. Individual ratings remain subject to review. Older 3–5 star scale is normalized to 1–3; the reviewed Paleolithic/Jomon three-level scale is retained. No unreviewed ID or private audit data is included.
const PUBLIC_PRIORITY = Object.freeze({
  "SC-SOC-GEO-000015": 2,
  "SC-SOC-GEO-000016": 2,
  "SC-SOC-GEO-000017": 2,
  "SC-SOC-GEO-000018": 2,
  "SC-SOC-GEO-000019": 2,
  "SC-SOC-GEO-000020": 2,
  "SC-SOC-HIS-000022": 1,
  "SC-SOC-HIS-000024": 1,
  "SC-SOC-HIS-000027": 1,
  "SC-SOC-HIS-000029": 1,
  "SC-SOC-HIS-000031": 2,
  "SC-SOC-HIS-000036": 3,
  "SC-SOC-GEO-000039": 2,
  "SC-SOC-GEO-000041": 2,
  "SC-SOC-GEO-000042": 2,
  "SC-SOC-CIV-000045": 2,
  "SC-SOC-CIV-000048": 3,
  "SC-SOC-CIV-000049": 3,
  "SC-SOC-CIV-000050": 3,
  "SC-SOC-CIV-000051": 2,
  "SC-SOC-CIV-000052": 2,
  "SC-SOC-CIV-000053": 3,
  "SC-SOC-CIV-000054": 3,
  "SC-SOC-CIV-000055": 3,
  "SC-SOC-CIV-000057": 3,
  "SC-SOC-CIV-000059": 3,
  "SC-SOC-CIV-000061": 2,
  "SC-SOC-CIV-000062": 3,
  "SC-SOC-CIV-000063": 2,
  "SC-SOC-GEO-000065": 3,
  "SC-SOC-GEO-000066": 2,
  "SC-SOC-HIS-000067": 1,
  "SC-SOC-HIS-000068": 1,
  "SC-SOC-HIS-000069": 3,
  "SC-SOC-HIS-000070": 3,
  "SC-SOC-HIS-000071": 3,
  "SC-SOC-HIS-000072": 1,
  "SC-SOC-HIS-000073": 1,
  "SC-SOC-HIS-000074": 1,
  "SC-SOC-HIS-000075": 1,
  "SC-SOC-HIS-000076": 1,
  "SC-SOC-HIS-000077": 2,
  "SC-SOC-HIS-000078": 1,
  "SC-SOC-HIS-000080": 1,
  "SC-SOC-HIS-000081": 1,
  "SC-SOC-HIS-000082": 1,
  "SC-SOC-HIS-000083": 1,
  "SC-SOC-HIS-000084": 1,
  "SC-SOC-HIS-000085": 1,
  "SC-SOC-HIS-000087": 1,
  "SC-SOC-HIS-000088": 1,
  "SC-SOC-HIS-000089": 1,
  "SC-SOC-HIS-000090": 1,
  "SC-SOC-HIS-000091": 1,
  "SC-SOC-HIS-000092": 1,
  "SC-SOC-HIS-000094": 1,
  "SC-SOC-HIS-000095": 1,
  "SC-SOC-HIS-000096": 1,
  "SC-SOC-HIS-000097": 1,
  "SC-SOC-HIS-000098": 1,
  "SC-SOC-HIS-000099": 1,
  "SC-SOC-HIS-000100": 1,
  "SC-SOC-HIS-000101": 1,
  "SC-SOC-HIS-000102": 2,
  "SC-SOC-HIS-000103": 1,
  "SC-SOC-HIS-000104": 2,
  "SC-SOC-HIS-000105": 2,
  "SC-SOC-HIS-000106": 2,
  "SC-SOC-HIS-000107": 1,
  "SC-SOC-HIS-000108": 1,
  "SC-SOC-HIS-000109": 1,
  "SC-SOC-HIS-000110": 1,
  "SC-SOC-HIS-000111": 1,
  "SC-SOC-HIS-000112": 1,
  "SC-SOC-HIS-000113": 1,
  "SC-SOC-HIS-000114": 2,
  "SC-SOC-HIS-000115": 3,
  "SC-SOC-HIS-000116": 3,
  "SC-SOC-HIS-000117": 2,
  "SC-SOC-HIS-000118": 2,
  "SC-SOC-HIS-000119": 2,
  "SC-SOC-HIS-000120": 2,
  "SC-SOC-HIS-000121": 2,
  "SC-SOC-HIS-000122": 3,
  "SC-SOC-HIS-000123": 3,
  "SC-SOC-HIS-000124": 3,
  "SC-SOC-HIS-000125": 2,
  "SC-SOC-HIS-000126": 2,
  "SC-SOC-HIS-000127": 2,
  "SC-SOC-HIS-000128": 3,
  "SC-SOC-HIS-000129": 1,
  "SC-SOC-HIS-000130": 1,
  "SC-SOC-HIS-000131": 1,
  "SC-SOC-HIS-000132": 1,
  "SC-SOC-HIS-000133": 1,
  "SC-SOC-HIS-000134": 1,
  "SC-SOC-HIS-000135": 1,
  "SC-SOC-HIS-000136": 1,
  "SC-SOC-HIS-000137": 1,
  "SC-SOC-HIS-000138": 1,
  "SC-SOC-HIS-000139": 1,
  "SC-SOC-HIS-000140": 1,
  "SC-SOC-HIS-000141": 1,
  "SC-SOC-HIS-000142": 1,
  "SC-SOC-HIS-000143": 1,
  "SC-SOC-HIS-000144": 1,
  "SC-SOC-HIS-000145": 1,
  "SC-SOC-HIS-000146": 1,
  "SC-SOC-HIS-000147": 1,
  "SC-SOC-HIS-000148": 1,
  "SC-SOC-HIS-000149": 1,
  "SC-SOC-HIS-000152": 1,
  "SC-SOC-HIS-000153": 2,
  "SC-SOC-HIS-000154": 1,
  "SC-SOC-HIS-000155": 1,
  "SC-SOC-HIS-000156": 1,
  "SC-SOC-HIS-000157": 1,
  "SC-SOC-HIS-000158": 1,
  "SC-SOC-HIS-000159": 3,
  "SC-SOC-HIS-000160": 2,
  "SC-SOC-HIS-000161": 2,
  "SC-SOC-HIS-000162": 2,
  "SC-SOC-HIS-000163": 2,
  "SC-SOC-HIS-000164": 2,
  "SC-SOC-HIS-000165": 2,
  "SC-SOC-HIS-000166": 2,
  "SC-SOC-HIS-000167": 2,
  "SC-SOC-HIS-000168": 3,
  "SC-SOC-HIS-000169": 3,
  "SC-SOC-HIS-000170": 3,
  "SC-SOC-HIS-000171": 3,
  "SC-SOC-HIS-000172": 3,
  "SC-SOC-HIS-000173": 1,
  "SC-SOC-HIS-000174": 1,
  "SC-SOC-HIS-000175": 1,
  "SC-SOC-HIS-000176": 1,
  "SC-SOC-HIS-000177": 2,
  "SC-SOC-HIS-000178": 1,
  "SC-SOC-HIS-000179": 1,
  "SC-SOC-HIS-000180": 1,
  "SC-SOC-HIS-000181": 1,
  "SC-SOC-HIS-000182": 1,
  "SC-SOC-HIS-000183": 1,
  "SC-SOC-HIS-000184": 1,
  "SC-SOC-HIS-000185": 1,
  "SC-SOC-HIS-000186": 1,
  "SC-SOC-HIS-000188": 1,
  "SC-SOC-HIS-000189": 1,
  "SC-SOC-HIS-000190": 2,
  "SC-SOC-HIS-000192": 1,
  "SC-SOC-HIS-000194": 2,
  "SC-SOC-HIS-000196": 2,
  "SC-SOC-HIS-000197": 2,
  "SC-SOC-HIS-000198": 3,
  "SC-SOC-HIS-000199": 2,
  "SC-SOC-HIS-000200": 2,
  "SC-SOC-HIS-000201": 3,
  "SC-SOC-HIS-000202": 2,
  "SC-SOC-HIS-000203": 3,
  "SC-SOC-GEO-000204": 3,
  "SC-SOC-GEO-000205": 3,
  "SC-SOC-GEO-000206": 2,
  "SC-SOC-GEO-000207": 3,
  "SC-SOC-GEO-000208": 3,
  "SC-SOC-CIV-000209": 2,
  "SC-SOC-CIV-000210": 2,
  "SC-SOC-CIV-000211": 3,
  "SC-SOC-CIV-000212": 3,
  "SC-SOC-CIV-000213": 3,
  "SC-SOC-HIS-000214": 3,
  "SC-SOC-HIS-000215": 3,
  "SC-SOC-HIS-000216": 1,
  "SC-SOC-HIS-000217": 1,
  "SC-SOC-HIS-000218": 1,
  "SC-SOC-HIS-000220": 3,
  "SC-SOC-HIS-000221": 1,
  "SC-SOC-HIS-000223": 1,
  "SC-SOC-HIS-000224": 1,
  "SC-SOC-HIS-000225": 1,
  "SC-SOC-HIS-000226": 1,
  "SC-SOC-HIS-000227": 1,
  "SC-SOC-HIS-000228": 1,
  "SC-SOC-HIS-000230": 1,
  "SC-SOC-HIS-000231": 2,
  "SC-SOC-HIS-000232": 1,
  "SC-SOC-HIS-000233": 1,
  "SC-SOC-HIS-000234": 1,
  "SC-SOC-HIS-000235": 2,
  "SC-SOC-HIS-000236": 2,
  "SC-SOC-HIS-000237": 3,
  "SC-SOC-HIS-000238": 3,
  "SC-SOC-HIS-000239": 2,
  "SC-SOC-HIS-000240": 2,
  "SC-SOC-HIS-000241": 2,
  "SC-SOC-HIS-000242": 3,
  "SC-SOC-GEO-000243": 3,
  "SC-SOC-GEO-000244": 3,
  "SC-SOC-GEO-000245": 3,
  "SC-SOC-GEO-000246": 3,
  "SC-SOC-GEO-000247": 3,
  "SC-SOC-GEO-000248": 3,
  "SC-SOC-GEO-000249": 2,
  "SC-SOC-GEO-000250": 2,
  "SC-SOC-GEO-000251": 2,
  "SC-SOC-GEO-000252": 3,
  "SC-SOC-CIV-000253": 3,
  "SC-SOC-CIV-000254": 3,
  "SC-SOC-CIV-000255": 3,
  "SC-SOC-CIV-000256": 3,
  "SC-SOC-CIV-000257": 2,
  "SC-SOC-CIV-000258": 3,
  "SC-SOC-CIV-000259": 3,
  "SC-SOC-CIV-000260": 2,
  "SC-SOC-CIV-000261": 3,
  "SC-SOC-CIV-000262": 3,
  "SC-SOC-HIS-000263": 1,
  "SC-SOC-HIS-000264": 1,
  "SC-SOC-GEO-000266": 3,
  "SC-SOC-CIV-000267": 3,
  "SC-SOC-CIV-000268": 2,
  "SC-SOC-HIS-000272": 3,
  "SC-SOC-HIS-000274": 1,
  "SC-SOC-HIS-000275": 1,
  "SC-SOC-HIS-000279": 1,
  "SC-SOC-HIS-000283": 1,
  "SC-SOC-HIS-000284": 1,
  "SC-SOC-HIS-000288": 2,
  "SC-SOC-HIS-000289": 3,
  "SC-SOC-HIS-000290": 3,
  "SC-SOC-HIS-000291": 2,
  "SC-SOC-HIS-000292": 2,
  "SC-SOC-HIS-000293": 3,
  "SC-SOC-GEO-000294": 2,
  "SC-SOC-GEO-000295": 3,
  "SC-SOC-GEO-000296": 2,
  "SC-SOC-GEO-000298": 3,
  "SC-SOC-CIV-000299": 2,
  "SC-SOC-CIV-000300": 3,
  "SC-SOC-CIV-000301": 3,
  "SC-SOC-CIV-000302": 2,
  "SC-SOC-CIV-000303": 2,
  "SC-SOC-CIV-000304": 2,
  "SC-SOC-CIV-000305": 2,
  "SC-SOC-CIV-000306": 2,
  "SC-SOC-CIV-000307": 2,
  "SC-SOC-CIV-000308": 3,
  "SC-SOC-HIS-000309": 3,
  "SC-SOC-HIS-000310": 3,
  "SC-SOC-HIS-000314": 1,
  "SC-SOC-HIS-000315": 1,
  "SC-SOC-HIS-000319": 1,
  "SC-SOC-HIS-000320": 2,
  "SC-SOC-HIS-000321": 1,
  "SC-SOC-HIS-000322": 2,
  "SC-SOC-HIS-000325": 3,
  "SC-SOC-HIS-000326": 3,
  "SC-SOC-GEO-000299": 2,
  "SC-SOC-HIS-GAP10-000001": 1,
  "SC-SOC-HIS-GAP10-000002": 1,
  "SC-SOC-HIS-GAP10-000003": 1,
  "SC-SOC-HIS-GAP10-000004": 1,
  "SC-SOC-HIS-GAP10-000005": 1,
  "SC-SOC-HIS-GAP10-000006": 1,
  "SC-SOC-HIS-GAP10-000008": 1,
  "SC-SOC-HIS-GAP10-000010": 1,
  "SC-SOC-OLDSTONE52-00001": 2,
  "SC-SOC-OLDSTONE52-00002": 2,
  "SC-SOC-OLDSTONE52-00004": 2,
  "SC-SOC-OLDSTONE52-00005": 2,
  "SC-SOC-OLDSTONE52-00006": 2,
  "SC-SOC-OLDSTONE52-00007": 2,
  "SC-SOC-OLDSTONE52-00008": 2,
  "SC-SOC-OLDSTONE53-00001": 2,
  "SC-SOC-OLDSTONE53-00002": 2,
  "SC-SOC-OLDSTONE53-00003": 2,
  "SC-SOC-OLDSTONE53-00005": 2,
  "SC-SOC-OLDSTONE53-00006": 2,
  "SC-SOC-OLDSTONE53-00009": 2,
  "SC-SOC-JOMON54-00001": 2,
  "SC-SOC-JOMON54-00003": 2,
  "SC-SOC-JOMON54-00004": 2,
  "SC-SOC-JOMON54-00005": 2,
  "SC-SOC-JOMON54-00006": 2,
  "SC-SOC-JOMON54-00007": 2,
  "SC-SOC-JOMON54-00008": 2,
  "SC-SOC-JOMON54-00009": 2,
  "SC-SOC-JOMON54-00010": 2,
  "SC-SOC-JOMON54-00011": 2,
  "SHR-HS-HIS-20261126-004": 3,
  "SHR-HS-HIS-20261126-001": 3,
  "SHR-HS-HIS-20261126-PAL-002": 1,
  "SHR-HS-HIS-20261126-PAL-003": 1,
  "SHR-HS-HIS-20261126-PAL-004": 1,
  "SHR-HS-HIS-20261126-PAL-005": 1,
  "SHR-HS-HIS-20261126-003": 3,
  "SHR-HS-HIS-20261126-PAL-006": 1,
  "SHR-HS-HIS-20261126-PAL-007": 1,
  "SHR-HS-HIS-20261126-PAL-001": 1,
  "SHR-HS-HIS-20261126-002": 2
});
const ADDED_PUBLIC_PRIORITY = Object.freeze({"SC-SOC-HIS-000378":2,"SC-SOC-HIS-000327":3,"SC-SOC-GAP50-000003":2,"SC-SOC-ORIGIN51-00008":3,"SHR-HS-HIS-20261127-JOM-001":2,"SHR-HS-HIS-20261127-JOM-002":1,"SHR-HS-HIS-20261127-JOM-003":1,"SHR-HS-HIS-20261127-JOM-004":2,"SC-SOC-HIS-GAP-STD-000003":3,"SC-SOC-GAP50-000002":3,"SC-SOC-ORIGIN51-00007":3,"SHR-HS-HIS-20261128-JOM-001":3,"SHR-HS-HIS-20261128-JOM-002":3,"SC-SOC-ORIGIN51-00009":3,"SC-SOC-ORIGIN51-00010":3,"SC-SOC-ORIGIN51-00011":3,"SC-SOC-YAYOI55-00001":2,"SC-SOC-YAYOI55-00004":2,"SC-SOC-YAYOI55-00005":2,"SC-SOC-YAYOI-DRAFT-20261011-004":3,"SC-SOC-YAYOI-DRAFT-20261011-011":3,"SC-SOC-YAYOI-DRAFT-20261011-013":3,"SC-SOC-YAYOI-BASE-20261011-002":3,"SC-SOC-YAYOI-BASE-20261011-003":3,"SC-SOC-YAYOI-BASE-20261011-007":2,"SC-SOC-YAYOI-DRAFT-20261011-001":3,"SC-SOC-YAYOI-DRAFT-20261011-022":3,"SC-SOC-YAYOI-DRAFT-20261011-025":2,"SC-SOC-YAYOI-DRAFT-20261011-026":2,"SC-SOC-YAYOI-BASE-20261011-001":3,"SC-SOC-YAYOI-BASE-20261011-006":2,"SC-SOC-YAYOI-DRAFT-20261011-017":1,"SC-SOC-YAYOI-DRAFT-20261011-018":2,"SC-SOC-YAYOI-DRAFT-20261011-012":3,"SC-SOC-YAYOI-APP-20261011-007":1,"SC-SOC-YAYOI-DRAFT-20261011-014":2,"SC-SOC-KOFUN-DRAFT-20261011-013":3,"SC-SOC-KOFUN-DRAFT-20261011-015":2,"SC-SOC-KOFUN-DRAFT-20261011-017":2,"SC-SOC-KOFUN-DRAFT-20261011-005":2,"SC-SOC-KOFUN-DRAFT-20261011-009":2,"SC-SOC-HIS-000339":3,"SC-SOC-HIS-000346":3,"SC-SOC-HIS-000347":3,"SC-SOC-HIS-000350":2,"SC-SOC-HIS-000352":3,"SC-SOC-HIS-LEVEL-000014":3,"SC-SOC-HIS-LEVEL-000015":3,"SC-SOC-HIS-LEVEL-000026":3,"SC-SOC-HIS-GAP-STD-000005":3,"SC-SOC-HIS-GAP17-000005":3,"SC-SOC-HIS-GAP17-000007":3,"SC-SOC-HIS-GAP17-000008":3,"SC-SOC-HIS-GAP17-000009":3,"SC-SOC-HIS-GAP17-000010":2,"SC-SOC-HIS-GAP17-000012":2,"SC-SOC-GAP50-000011":2,"SC-SOC-GAP50-000012":3,"SC-SOC-GAP50-000013":3,"SC-SOC-GAP50-000018":2,"SC-SOC-GAP50-000021":3,"SC-SOC-GAP50-000022":3,"SC-SOC-ORIGIN51-00014":3,"SC-SOC-ORIGIN51-00015":3,"SC-SOC-ORIGIN51-00016":2,"SC-SOC-ORIGIN51-00017":2,"SC-SOC-HIS-WEB26-000001":3,"SC-SOC-HIS-WEB26-000002":2,"SC-SOC-HIS-WEB26-000003":2,"SC-SOC-HIS-WEB26-000004":3,"SC-SOC-HIS-WEB26-000006":3,"SC-SOC-KOFUN-DRAFT-20261011-014":3,"SC-SOC-KOFUN-DRAFT-20261011-016":2,"SC-SOC-KOFUN-DRAFT-20261011-003":2,"SC-SOC-KOFUN-DRAFT-20261011-006":2,"SC-SOC-KOFUN-DRAFT-20261011-007":2,"SHR-HS-HIS-20261128-KOF-001":3,"SHR-HS-HIS-20261128-KOF-002":2,"SHR-HS-HIS-20261128-KOF-003":2,"SHR-HS-HIS-20261128-KOF-004":1,"SHR-HS-HIS-20261128-KOF-005":3,"SHR-HS-HIS-20261128-KOF-006":2,"SC-CAND-20261017-001":3,"SC-CAND-20261017-003":3,"SC-CAND-20261017-006":3,"SC-CAND-20261017-007":3,"SC-CAND-20261017-002":2,"SHR-HS-HIS-20261128-ASK-001":3,"SHR-HS-HIS-20261128-ASK-002":3,"SHR-HS-HIS-20261128-ASK-003":3,"SC-CAND-20261017-013":2,"SHR-HS-HIS-20261128-ASK-004":3,"SHR-HS-HIS-20261128-ASK-005":3,"SHR-HS-HIS-20261128-ASK-006":3,"SHR-HS-HIS-20261128-ASK-007":3,"SHR-HS-HIS-20261128-ASK-008":2,"SHR-HS-HIS-20261128-ASK-009":3,"SHR-HS-HIS-20261128-ASK-010":3,"SHR-HS-HIS-20261128-ASK-011":2,"SHR-HS-HIS-20261128-ASK-012":2,"SHR-HS-HIS-20261128-ASK-013":2,"SHR-HS-HIS-20261128-ASK-014":1,"SHR-HS-HIS-20261128-ASK-015":2,"SC-CAND-20261017-009":3,"SC-CAND-20261017-010":2,"SC-CAND-20261017-011":2,"SC-CAND-20261017-014":3,"SC-CAND-20261017-019":3,"SC-CAND-20261017-021":2,"SC-CAND-20261017-018":3,"SC-CAND-20261017-020":2,"SHR-HS-HIS-20261128-NAR-001":3,"SHR-HS-HIS-20261128-NAR-002":3,"SHR-HS-HIS-20261128-NAR-003":3,"SC-CAND-20261017-005":2,"SHR-HS-HIS-20261128-NAR-004":3,"SHR-HS-HIS-20261128-NAR-005":2,"SHR-HS-HIS-20261128-NAR-006":3,"SHR-HS-HIS-20261128-NAR-007":2,"SHR-HS-HIS-20261128-NAR-008":2,"SHR-HS-HIS-20261128-ASKNAR-001":2,"SHR-HS-HIS-20261128-ASKNAR-002":2,"SHR-HS-HIS-20261128-ASKNAR-003":3,"SHR-HS-HIS-20261128-ASKNAR-004":3,"SHR-HS-HIS-20261128-ASKNAR-005":2,"SHR-HS-HIS-20261128-ASKNAR-006":2,"SHR-HS-HIS-20261128-ASKNAR-007":1,"SHR-HS-HIS-20261128-ASKNAR-008":2,"SHR-HS-HIS-20261128-ASKNAR-009":2,"SHR-HS-HIS-20261128-ASKNAR-010":2,"SHR-HS-HIS-20261128-ASKNAR-011":2,"SHR-HS-HIS-20261128-ASKNAR-012":1,"SHR-HS-HIS-20261128-ASKNAR-013":1,"SHR-HS-HIS-20261128-ASKNAR-014":2,"SHR-HS-HIS-20261128-ASKNAR-015":2,"SHR-HS-HIS-20261128-ASKNAR-016":2,"SHR-HS-HIS-20261128-HEI-001":3,"SHR-HS-HIS-20261128-HEI-002":3,"SHR-HS-HIS-20261128-HEI-003":3,"SHR-HS-HIS-20261128-HEI-004":3,"SHR-HS-HIS-20261128-HEI-005":3,"SHR-HS-HIS-20261128-HEI-006":3,"SHR-HS-HIS-20261128-HEI-007":3,"SHR-HS-HIS-20261128-HEI-008":2,"SHR-HS-HIS-20261128-HEI-009":3,"SHR-HS-HIS-20261128-HEI-010":2,"SHR-HS-HIS-20261128-HEI-011":3,"SHR-HS-HIS-20261128-HEI-012":3,"SC-SOC-HIS-000334":2,"SC-SOC-HIS-000345":3,"SC-SOC-HIS-000348":1,"SC-SOC-HIS-000351":2,"SC-SOC-HIS-000353":3,"SC-SOC-HIS-000360":3,"SC-SOC-HIS-000381":3,"SC-SOC-HIS-000383":3,"SC-SOC-HIS-000394":3,"SC-SOC-HIS-EXT-000025":3,"SC-SOC-HIS-EXT-000026":3,"SC-SOC-HIS-EXT-000027":3,"SC-SOC-HIS-EXT-000028":3,"SC-SOC-HIS-EXT-000029":3,"SC-SOC-HIS-EXT-000039":3,"SC-SOC-HIS-EXT-000041":3,"SC-SOC-HIS-EXT-000057":3,"SC-SOC-HIS-EXT-000058":3,"SC-SOC-HIS-EXT-000059":3,"SC-SOC-HIS-EXT-000060":3,"SC-SOC-HIS-LEVEL-000004":3,"SC-SOC-HIS-LEVEL-000009":2,"SC-SOC-HIS-LEVEL-000011":3,"SC-SOC-HIS-LEVEL-000021":3,"SC-SOC-HIS-DEEP-000007":3,"SC-SOC-HIS-DEEP-000017":3,"SC-SOC-HIS-LEVEL-000033":2,"SC-SOC-HIS-DEEP-000006":2,"SC-SOC-HIS-DEEP-000008":3,"SC-SOC-HIS-DEEP-000024":2,"SC-SOC-HIS-DEEP-000026":2,"SC-SOC-HIS-DEEP-000028":2,"SC-SOC-HIS-DEEP-000030":2,"SC-SOC-HIS-DEEP-000032":2,"SC-SOC-HIS-GAP10-000007":3,"SC-SOC-HIS-GAP17-000016":3,"SC-SOC-HIS-GAP17-000017":3,"SC-SOC-HIS-GAP17-000018":3,"SC-SOC-HIS-GAP17-000019":2,"SHR-HS-HIS-20261128-KAM-001":3,"SHR-HS-HIS-20261128-KAM-002":3,"SHR-HS-HIS-20261128-KAM-003":2,"SHR-HS-HIS-20261128-KAM-004":3,"SHR-HS-HIS-20261128-KAM-005":3,"SHR-HS-HIS-20261128-KAM-006":3,"SHR-HS-HIS-20261128-KAM-007":3,"SHR-HS-HIS-20261128-KAM-008":3,"SHR-HS-HIS-20261128-MUR-001":3,"SHR-HS-HIS-20261128-MUR-002":3,"SHR-HS-HIS-20261128-MUR-003":3,"SHR-HS-HIS-20261128-MUR-004":2,"SHR-HS-HIS-20261128-MUR-005":2,"SHR-HS-HIS-20261128-MUR-006":2,"SHR-HS-HIS-20261128-MUR-007":3,"SHR-HS-HIS-20261128-MUR-008":2,"SHR-HS-HIS-20261128-MUR-009":1,"SHR-HS-HIS-20261128-MUR-010":3,"SHR-HS-HIS-20261128-MUR-011":2,"SHR-HS-HIS-20261128-MUR-012":3,"SHR-HS-HIS-20261128-SEN-001":3,"SHR-HS-HIS-20261128-SEN-002":2,"SHR-HS-HIS-20261128-SEN-003":2,"SHR-HS-HIS-20261128-SEN-004":2,"SHR-HS-HIS-20261128-SEN-005":2,"SHR-HS-HIS-20261128-SEN-006":2,"SHR-HS-HIS-20261128-SEN-007":2,"SHR-HS-HIS-20261129-SEN-011":2,"SHR-HS-HIS-20261129-SEN-012":2,"SHR-HS-HIS-20261129-SEN-013":2,"SHR-HS-HIS-20261129-SEN-014":2,"SHR-HS-HIS-20261129-SEN-015":2,"SHR-HS-HIS-20261129-SEN-016":2,"SHR-HS-HIS-20261129-SEN-017":2,"SHR-HS-HIS-20261129-SEN-018":3,"SHR-HS-HIS-20261129-SEN-019":3,"SHR-HS-HIS-20261129-SEN-020":2,"SHR-HS-HIS-20261129-SEN-021":2,"SHR-HS-HIS-20261129-SEN-022":2,"SHR-HS-HIS-20261129-SHO-001":3,"SHR-HS-HIS-20261129-SHO-002":3,"SHR-HS-HIS-20261129-SHO-003":3,"SHR-HS-HIS-20261129-SHO-004":3,"SHR-HS-HIS-20261129-SHO-005":3,"SHR-HS-HIS-20261129-SHO-006":3,"SHR-HS-HIS-20261129-SHO-007":3,"SHR-HS-HIS-20261129-SHO-008":3,"SHR-HS-HIS-20261129-SHO-009":3,"SHR-HS-HIS-20261129-SHO-010":3,"SHR-HS-HIS-20261129-SHO-011":3,"SHR-HS-HIS-20261129-SHO-012":3,"SHR-HS-HIS-20261129-SHO-013":3,"SHR-HS-HIS-20261129-SHO-014":2,"SHR-HS-HIS-20261129-SHO-015":3,"SHR-HS-HIS-20261129-SHO-016":3,"SHR-HS-HIS-20261129-SHO-017":3,"SHR-HS-HIS-20261129-SHO-018":3,"SHR-HS-HIS-20261129-SHO-019":3,"SHR-HS-HIS-20261129-SHO-020":3});
const ANSWER_IMAGE_ID = "SC-SOC-OLDSTONE53-00005";
const ANSWER_IMAGE_PATH = "/media/learning/ice-age-sea-level.svg";
const ICE_AGE_DIAGRAM = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 460\" role=\"img\" aria-labelledby=\"title desc\">\n<title id=\"title\">氷期の海面低下と陸地の広がり</title><desc id=\"desc\">同じ地形を上下に比較。海面が低下すると浅い海底の一部が陸地として現れる。実際の地図や縮尺を表すものではない。</desc>\n<rect width=\"640\" height=\"460\" fill=\"#fffaf0\" rx=\"14\"/><g font-family=\"sans-serif\" fill=\"#302b29\">\n<text x=\"320\" y=\"30\" text-anchor=\"middle\" font-size=\"22\" font-weight=\"bold\">海面が下がると？</text>\n<text x=\"24\" y=\"64\" font-size=\"18\" font-weight=\"bold\">海面が高いとき</text>\n<rect x=\"24\" y=\"78\" width=\"592\" height=\"140\" rx=\"6\" fill=\"#e9f0f5\"/>\n<path d=\"M24 218V108H120L190 126 280 164 340 190 420 212 616 218Z\" fill=\"#b79665\"/>\n<path d=\"M190 126H616V218L420 212 340 190 280 164Z\" fill=\"#61a5c8\"/>\n<path d=\"M24 108H120L190 126 280 164 340 190 420 212 616 218\" stroke=\"#765735\" stroke-width=\"3\" fill=\"none\"/>\n<path d=\"M190 126H616\" stroke=\"#226c9b\" stroke-width=\"3\"/>\n<text x=\"75\" y=\"99\" font-size=\"17\" text-anchor=\"middle\">陸地</text><text x=\"501\" y=\"155\" font-size=\"17\" text-anchor=\"middle\">海</text>\n<text x=\"24\" y=\"258\" font-size=\"18\" font-weight=\"bold\">氷期：海面が低いとき</text>\n<rect x=\"24\" y=\"272\" width=\"592\" height=\"140\" rx=\"6\" fill=\"#e9f0f5\"/>\n<path d=\"M24 412V302H120L190 320 280 358 340 384 420 406 616 412Z\" fill=\"#b79665\"/>\n<path d=\"M340 384H616V412L420 406Z\" fill=\"#61a5c8\"/>\n<path d=\"M190 320L280 358 340 384V412H190Z\" fill=\"#e5bd64\"/>\n<path d=\"M24 302H120L190 320 280 358 340 384 420 406 616 412\" stroke=\"#765735\" stroke-width=\"3\" fill=\"none\"/>\n<path d=\"M190 320H616\" stroke=\"#527b98\" stroke-width=\"2\" stroke-dasharray=\"6 5\"/><path d=\"M340 384H616\" stroke=\"#226c9b\" stroke-width=\"3\"/>\n<path d=\"M470 327V376M461 367L470 376 479 367\" stroke=\"#226c9b\" stroke-width=\"3\" fill=\"none\"/>\n<text x=\"485\" y=\"350\" font-size=\"16\">海面低下</text><text x=\"245\" y=\"397\" font-size=\"16\" text-anchor=\"middle\">新たな陸地</text>\n<text x=\"320\" y=\"444\" text-anchor=\"middle\" font-size=\"15\" fill=\"#5b5350\">模式図（実際の地形・縮尺とは異なります）</text></g></svg>";
const CHIPPED_STONE_IMAGE_PATH = "/media/learning/chipped-stone-tool.svg";
const CHIPPED_STONE_DIAGRAM = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 640 460\" role=\"img\" aria-labelledby=\"title desc\"><title id=\"title\">打製石器の模式図</title><desc id=\"desc\">石を打ち欠いて形を整えた石器の一例。実物の写真ではない。</desc><rect width=\"640\" height=\"460\" fill=\"#fffdf9\"/><g stroke=\"#51483d\" stroke-width=\"2.5\" stroke-linejoin=\"round\"><path d=\"M322 40 L287 78 254 129 225 193 209 258 228 326 265 382 318 411 369 384 405 328 428 265 411 201 380 138 349 81 Z\" fill=\"#80776b\"/><path d=\"M322 40 287 78 254 129 279 153 321 127 349 81Z\" fill=\"#b6aa98\"/><path d=\"M322 40 349 81 380 138 355 169 321 127Z\" fill=\"#918575\"/><path d=\"M254 129 225 193 209 258 258 248 279 153Z\" fill=\"#9e9383\"/><path d=\"M279 153 321 127 355 169 332 225 258 248Z\" fill=\"#c3b7a5\"/><path d=\"M355 169 380 138 411 201 428 265 384 251 332 225Z\" fill=\"#6c665d\"/><path d=\"M209 258 228 326 265 382 286 326 258 248Z\" fill=\"#776d60\"/><path d=\"M258 248 332 225 384 251 349 312 286 326Z\" fill=\"#a79b88\"/><path d=\"M384 251 428 265 405 328 369 384 349 312Z\" fill=\"#948776\"/><path d=\"M286 326 349 312 369 384 318 411 265 382Z\" fill=\"#b0a38f\"/></g><g fill=\"none\" stroke=\"#e0d6c5\" stroke-width=\"2\" opacity=\".65\"><path d=\"M287 85Q302 98 307 120M239 193Q255 200 266 222M295 164Q304 179 315 188M363 185Q380 203 389 224M286 267Q308 274 329 291M239 287Q251 310 266 322M365 331Q378 345 379 360M291 353Q307 369 318 386\"/></g><g font-family=\"sans-serif\" fill=\"#403b35\"><text x=\"320\" y=\"440\" font-size=\"16\" text-anchor=\"middle\">打製石器の一例（模式図・実物写真ではありません）</text></g></svg>";
function answerImage(q){if(q.id==="SC-SOC-HIS-000170")return {answer_image_url:"/assets/learning/chipped-stone-tool.webp",answer_image_alt:"石を打ち欠いて形を整えた打製石器の一例。AI生成の参考イメージで、実物写真ではありません。",answer_image_caption:"SHIRUNOERA 作成・AI生成参考イメージ（実物写真ではありません）",answer_image_width:800,answer_image_height:600};return q.id===ANSWER_IMAGE_ID?{answer_image_url:ANSWER_IMAGE_PATH,answer_image_alt:"同じ地形で海面が低下すると浅い海底の一部が陸地になる模式図"}:{};}
// ID-scoped metadata for revised, not-yet-published geography questions.
// These entries do not register questions: only the approved CSV is served.
const REVIEWED_GEO_GAP14_METADATA = Object.freeze({
  "SC-SOC-GEO-GAP14-000005": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 2
  },
  "SC-SOC-GEO-GAP14-000006": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 2
  },
  "SC-SOC-GEO-GAP14-000007": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000008": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 1
  },
  "SC-SOC-GEO-GAP14-000009": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 1
  },
  "SC-SOC-GEO-GAP14-000010": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000011": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 2
  },
  "SC-SOC-GEO-GAP14-000012": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 1
  },
  "SC-SOC-GEO-GAP14-000013": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 2
  },
  "SC-SOC-GEO-GAP14-000014": {
    "display": [
      "日本の地域的特色",
      "人口・都市"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000033": {
    "display": [
      "日本の地域的特色",
      "産業"
    ],
    "priority": 1
  },
  "SC-SOC-GEO-GAP14-000034": {
    "display": [
      "日本の地域的特色",
      "産業"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000035": {
    "display": [
      "日本の地域的特色",
      "産業"
    ],
    "priority": 2
  },
  "SC-SOC-GEO-GAP14-000041": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000042": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 1
  },
  "SC-SOC-GEO-GAP14-000043": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000044": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 3
  },
  "SC-SOC-GEO-GAP14-000045": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 2
  },
  "SC-SOC-GEO-GAP14-000046": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 2
  },
  "SC-SOC-GEO-GAP14-000047": {
    "display": [
      "世界の諸地域",
      "世界の産業と貿易"
    ],
    "priority": 2
  }
});
// Japanese editorial learning priority (provisional; not measured exam frequency).
// Approved public IDs only; matched MASTER AD/AE + PUBLIC/TRUE and exact feed version, 2026-12-10.
const JPN_PUBLIC_PRIORITY = Object.freeze({
  "SC-JPN-CL2-20261206-001": 1,
  "SC-JPN-CL2-20261206-002": 1,
  "SC-JPN-CL2-20261206-003": 2,
  "SC-JPN-CL2-20261206-004": 1,
  "SC-JPN-CL2-20261206-005": 2,
  "SC-JPN-CL2-20261206-006": 3,
  "SC-JPN-CL2-20261206-007": 3,
  "SC-JPN-CL2-20261206-008": 2,
  "SC-JPN-CL2-20261206-009": 3,
  "SC-JPN-CL2-20261206-010": 2,
  "SC-JPN-CL2-20261206-011": 3,
  "SC-JPN-CL2-20261206-012": 2,
  "SC-JPN-CL2-20261206-013": 2,
  "SC-JPN-CL3-20261209-001": 1,
  "SC-JPN-CL3-20261209-002": 2,
  "SC-JPN-CL3-20261209-003": 2,
  "SC-JPN-CL3-20261209-004": 3,
  "SC-JPN-CL3-20261209-005": 1,
  "SC-JPN-CLS-000025": 1,
  "SC-JPN-CLS-000026": 1,
  "SC-JPN-CLS-000027": 1,
  "SC-JPN-CLS-000028": 1,
  "SC-JPN-CLS-000029": 1,
  "SC-JPN-CLS-000030": 1,
  "SC-JPN-CLS-000039": 1,
  "SC-JPN-CLS-000040": 2,
  "SC-JPN-CLS-000056": 1,
  "SC-JPN-CLS-000057": 1,
  "SC-JPN-CLS-000058": 1,
  "SC-JPN-CLS-000059": 1,
  "SC-JPN-CLS-000060": 1,
  "SC-JPN-CLS-000061": 2,
  "SC-JPN-CLS-000062": 3,
  "SC-JPN-CLS-000063": 1,
  "SC-JPN-CLS-000064": 2,
  "SC-JPN-CLS-000065": 2,
  "SC-JPN-CLS-000066": 2,
  "SC-JPN-CLS-000068": 3,
  "SC-JPN-CLS-000069": 2,
  "SC-JPN-CLS-000071": 2,
  "SC-JPN-CLS-000072": 2,
  "SC-JPN-CLS-000073": 1,
  "SC-JPN-CLS-000074": 2,
  "SC-JPN-CLS-000075": 1,
  "SC-JPN-CLS-000076": 3,
  "SC-JPN-CMP-000001": 1,
  "SC-JPN-CMP-000002": 1,
  "SC-JPN-CMP-000003": 1,
  "SC-JPN-CMP-000004": 1,
  "SC-JPN-CMP-000005": 1,
  "SC-JPN-CMP-000006": 1,
  "SC-JPN-CMP-000007": 3,
  "SC-JPN-CMP-000008": 2,
  "SC-JPN-CMP-000009": 2,
  "SC-JPN-CMP-000010": 3,
  "SC-JPN-CMP-000011": 3,
  "SC-JPN-CMP-000012": 2,
  "SC-JPN-CMP-000013": 2,
  "SC-JPN-CMP-000014": 2,
  "SC-JPN-CMP-000015": 1,
  "SC-JPN-CMP-000016": 1,
  "SC-JPN-CMP-000017": 1,
  "SC-JPN-CMP-000018": 2,
  "SC-JPN-CMP-000019": 2,
  "SC-JPN-CMP-000020": 2,
  "SC-JPN-CMP-000021": 2,
  "SC-JPN-CMP-000022": 2,
  "SC-JPN-CMP-000023": 2,
  "SC-JPN-CMP-000024": 2,
  "SC-JPN-CMP-000025": 2,
  "SC-JPN-CMP-000026": 2,
  "SC-JPN-CMP-000027": 2,
  "SC-JPN-CMP-000028": 2,
  "SC-JPN-CMP-000029": 2,
  "SC-JPN-CMP-000030": 2,
  "SC-JPN-COMP-20261205-001": 1,
  "SC-JPN-COMP-20261205-002": 3,
  "SC-JPN-COMP-20261205-003": 3,
  "SC-JPN-COMP-20261205-004": 3,
  "SC-JPN-COMP-20261205-005": 3,
  "SC-JPN-COMP-20261205-006": 3,
  "SC-JPN-COMP-20261205-007": 3,
  "SC-JPN-COMP-20261205-008": 2,
  "SC-JPN-COMP-20261205-009": 2,
  "SC-JPN-COMP-20261205-010": 3,
  "SC-JPN-COMP-20261205-011": 3,
  "SC-JPN-COMP-20261205-012": 3,
  "SC-JPN-COMP-20261205-013": 3,
  "SC-JPN-COMP-20261205-014": 3,
  "SC-JPN-COMP-20261205-015": 3,
  "SC-JPN-COMP-20261205-016": 3,
  "SC-JPN-COMP-20261205-017": 3,
  "SC-JPN-COMP-20261205-018": 3,
  "SC-JPN-COMP-20261205-019": 3,
  "SC-JPN-COMP-20261205-020": 3,
  "SC-JPN-COMP-20261205-021": 3,
  "SC-JPN-COMP-20261205-022": 3,
  "SC-JPN-COMP-20261205-023": 3,
  "SC-JPN-COMP-20261205-024": 3,
  "SC-JPN-COMP-20261205-025": 3,
  "SC-JPN-COMP-20261205-026": 3,
  "SC-JPN-COMP-20261205-027": 3,
  "SC-JPN-COMP-20261205-028": 3,
  "SC-JPN-COMP-20261205-029": 3,
  "SC-JPN-COMP-20261205-030": 3,
  "SC-JPN-CONN-20261205-001": 3,
  "SC-JPN-CONN-20261205-002": 2,
  "SC-JPN-CONN-20261205-003": 2,
  "SC-JPN-CONN-20261205-004": 2,
  "SC-JPN-CONN-20261205-005": 2,
  "SC-JPN-CONN-20261205-006": 3,
  "SC-JPN-CONN-20261205-007": 2,
  "SC-JPN-CONN-20261205-008": 2,
  "SC-JPN-CONN-20261205-009": 1,
  "SC-JPN-CONN-20261205-010": 1,
  "SC-JPN-CONN-20261205-011": 2,
  "SC-JPN-CONN-20261205-012": 3,
  "SC-JPN-CONN-20261205-013": 2,
  "SC-JPN-CONN-20261205-014": 3,
  "SC-JPN-CONN-20261205-015": 2,
  "SC-JPN-CONN-20261205-016": 2,
  "SC-JPN-CONN-20261205-017": 2,
  "SC-JPN-CONN-20261205-018": 3,
  "SC-JPN-CONN-20261205-019": 3,
  "SC-JPN-CONN-20261205-020": 2,
  "SC-JPN-DAT-20261205-001": 1,
  "SC-JPN-DAT-20261205-002": 2,
  "SC-JPN-DAT-20261205-003": 2,
  "SC-JPN-DAT-20261205-004": 2,
  "SC-JPN-DAT-20261205-005": 2,
  "SC-JPN-DAT-20261205-006": 2,
  "SC-JPN-DAT-20261205-007": 2,
  "SC-JPN-DAT-20261205-008": 2,
  "SC-JPN-DAT-20261205-009": 2,
  "SC-JPN-DAT-20261205-010": 2,
  "SC-JPN-DAT-20261205-011": 2,
  "SC-JPN-DAT-20261205-012": 2,
  "SC-JPN-DAT-20261205-013": 2,
  "SC-JPN-DAT-20261205-014": 2,
  "SC-JPN-DAT-20261205-015": 2,
  "SC-JPN-DAT-20261205-016": 3,
  "SC-JPN-DAT-20261205-017": 3,
  "SC-JPN-DAT-20261205-018": 3,
  "SC-JPN-DAT-20261205-019": 3,
  "SC-JPN-DAT-20261205-020": 3,
  "SC-JPN-DAT-20261205-021": 3,
  "SC-JPN-DAT-20261205-022": 3,
  "SC-JPN-DAT-20261205-023": 3,
  "SC-JPN-DAT-20261205-024": 3,
  "SC-JPN-DAT-20261205-025": 3,
  "SC-JPN-END-20261206-001": 2,
  "SC-JPN-END-20261206-002": 3,
  "SC-JPN-END-20261206-003": 2,
  "SC-JPN-END-20261206-004": 3,
  "SC-JPN-END-20261206-005": 2,
  "SC-JPN-END-20261206-006": 3,
  "SC-JPN-END-20261206-007": 3,
  "SC-JPN-EXP-000041": 2,
  "SC-JPN-EXP-000042": 1,
  "SC-JPN-EXP-000043": 1,
  "SC-JPN-EXP-000044": 1,
  "SC-JPN-EXP-000045": 1,
  "SC-JPN-EXP-000046": 1,
  "SC-JPN-EXP-000047": 1,
  "SC-JPN-EXP-000048": 1,
  "SC-JPN-EXP-000049": 1,
  "SC-JPN-EXP-000050": 1,
  "SC-JPN-EXP-000051": 3,
  "SC-JPN-EXP-000052": 2,
  "SC-JPN-EXP-000053": 2,
  "SC-JPN-EXP-000054": 3,
  "SC-JPN-EXP-000055": 1,
  "SC-JPN-EXP-000056": 3,
  "SC-JPN-EXP-000057": 2,
  "SC-JPN-EXP-000058": 3,
  "SC-JPN-EXP-000059": 2,
  "SC-JPN-EXP-000060": 2,
  "SC-JPN-EXP-000061": 2,
  "SC-JPN-EXP-000062": 2,
  "SC-JPN-EXP-000064": 2,
  "SC-JPN-EXP-000065": 3,
  "SC-JPN-EXP-000066": 2,
  "SC-JPN-EXP-000067": 2,
  "SC-JPN-EXP-000068": 3,
  "SC-JPN-EXPB-20261205-001": 1,
  "SC-JPN-EXPB-20261205-002": 2,
  "SC-JPN-EXPB-20261205-003": 1,
  "SC-JPN-EXPB-20261205-004": 2,
  "SC-JPN-EXPB-20261205-005": 1,
  "SC-JPN-EXPB-20261205-006": 1,
  "SC-JPN-EXPB-20261205-007": 2,
  "SC-JPN-EXPB-20261205-008": 2,
  "SC-JPN-EXPB-20261205-009": 2,
  "SC-JPN-EXPB-20261205-010": 2,
  "SC-JPN-EXPB-20261205-011": 2,
  "SC-JPN-EXPB-20261205-012": 2,
  "SC-JPN-EXPB-20261205-013": 2,
  "SC-JPN-EXPB-20261205-014": 2,
  "SC-JPN-EXPB-20261205-015": 2,
  "SC-JPN-EXPB-20261205-016": 3,
  "SC-JPN-EXPB-20261205-017": 2,
  "SC-JPN-EXPB-20261205-018": 2,
  "SC-JPN-EXPB-20261205-019": 2,
  "SC-JPN-EXPB-20261205-020": 3,
  "SC-JPN-EXPB-20261205-021": 3,
  "SC-JPN-EXPB-20261205-022": 2,
  "SC-JPN-FIN-20261206-001": 1,
  "SC-JPN-FIN-20261206-002": 2,
  "SC-JPN-FIN-20261206-003": 2,
  "SC-JPN-FIN-20261206-004": 2,
  "SC-JPN-FIN-20261206-005": 3,
  "SC-JPN-FIN-20261206-006": 1,
  "SC-JPN-FIN-20261206-007": 2,
  "SC-JPN-FIN-20261206-008": 3,
  "SC-JPN-FIN-20261206-009": 2,
  "SC-JPN-FIN-20261206-010": 1,
  "SC-JPN-FIN-20261206-011": 3,
  "SC-JPN-FIN-20261206-012": 2,
  "SC-JPN-GAP-STD-000001": 1,
  "SC-JPN-GAP-STD-000002": 2,
  "SC-JPN-GAP-STD-000003": 2,
  "SC-JPN-GAP-STD-000004": 1,
  "SC-JPN-GAP-STD-000005": 2,
  "SC-JPN-GAP-STD-000006": 3,
  "SC-JPN-GAP-STD-000007": 1,
  "SC-JPN-GAP-STD-000008": 1,
  "SC-JPN-GAP-STD-000009": 1,
  "SC-JPN-GAP-STD-000011": 2,
  "SC-JPN-GAP-STD-000012": 2,
  "SC-JPN-GAP-STD-000015": 1,
  "SC-JPN-GAP-STD-000016": 1,
  "SC-JPN-GAP-STD-000017": 2,
  "SC-JPN-GAP-STD-000018": 2,
  "SC-JPN-GAP-STD-000019": 3,
  "SC-JPN-GAP-STD-000020": 2,
  "SC-JPN-GAP11-000005": 2,
  "SC-JPN-GAP11-000009": 2,
  "SC-JPN-GAP11-000010": 2,
  "SC-JPN-GAP11-000011": 2,
  "SC-JPN-GAP11-000012": 1,
  "SC-JPN-GAP11-000014": 2,
  "SC-JPN-GAP11-000016": 2,
  "SC-JPN-GAP11-000017": 1,
  "SC-JPN-GAP12-000001": 1,
  "SC-JPN-GAP12-000002": 3,
  "SC-JPN-GAP12-000003": 3,
  "SC-JPN-GAP12-000005": 2,
  "SC-JPN-GAP12-000006": 1,
  "SC-JPN-GAP12-000007": 1,
  "SC-JPN-GAP12-000008": 2,
  "SC-JPN-GAP12-000009": 3,
  "SC-JPN-GAP12-000010": 2,
  "SC-JPN-GAP12-000011": 1,
  "SC-JPN-GAP12-000012": 2,
  "SC-JPN-GAP12-000014": 3,
  "SC-JPN-GAP12-000015": 1,
  "SC-JPN-GAP22-000001": 2,
  "SC-JPN-GAP22-000002": 1,
  "SC-JPN-GAP22-000003": 2,
  "SC-JPN-GAP22-000004": 2,
  "SC-JPN-GAP22-000005": 2,
  "SC-JPN-GAP22-000006": 2,
  "SC-JPN-GAP22-000007": 1,
  "SC-JPN-GAP22-000008": 2,
  "SC-JPN-GAP22-000009": 2,
  "SC-JPN-GAP22-000010": 2,
  "SC-JPN-GAP22-000011": 3,
  "SC-JPN-GAP22-000012": 2,
  "SC-JPN-GAP22-000013": 3,
  "SC-JPN-GAP22-000014": 1,
  "SC-JPN-GAP22-000015": 2,
  "SC-JPN-GAP22-000017": 2,
  "SC-JPN-GAP22-000018": 2,
  "SC-JPN-GAP22-000019": 2,
  "SC-JPN-GAP22-000020": 3,
  "SC-JPN-GAP23-000002": 2,
  "SC-JPN-GAP23-000003": 1,
  "SC-JPN-GAP23-000004": 1,
  "SC-JPN-GAP23-000005": 2,
  "SC-JPN-GAP23-000007": 3,
  "SC-JPN-GAP23-000008": 2,
  "SC-JPN-GAP23-000009": 2,
  "SC-JPN-GAP23-000010": 2,
  "SC-JPN-GAP23-000011": 3,
  "SC-JPN-GAP23-000012": 1,
  "SC-JPN-GAP23-000013": 3,
  "SC-JPN-GAP23-000014": 3,
  "SC-JPN-GAP23-000016": 3,
  "SC-JPN-GAP23-000017": 3,
  "SC-JPN-GAP23-000018": 2,
  "SC-JPN-GAP23-000019": 1,
  "SC-JPN-GAP23-000020": 1,
  "SC-JPN-GAP24-000001": 3,
  "SC-JPN-GAP24-000002": 3,
  "SC-JPN-GAP24-000003": 3,
  "SC-JPN-GAP24-000004": 2,
  "SC-JPN-GAP24-000005": 3,
  "SC-JPN-GAP25-000001": 2,
  "SC-JPN-GAP25-000002": 1,
  "SC-JPN-GAP25-000003": 1,
  "SC-JPN-GAP25-000004": 3,
  "SC-JPN-GAP25-000005": 3,
  "SC-JPN-GAP26-000001": 2,
  "SC-JPN-GAP26-000002": 2,
  "SC-JPN-GAP26-000003": 2,
  "SC-JPN-GAP26-000004": 2,
  "SC-JPN-GAP27-000002": 2,
  "SC-JPN-GAP27-000003": 2,
  "SC-JPN-GAP27-000011": 1,
  "SC-JPN-GAP27-000012": 3,
  "SC-JPN-GAP27-000015": 2,
  "SC-JPN-GAP27-000017": 2,
  "SC-JPN-GAP27-000019": 2,
  "SC-JPN-GAP27-000020": 1,
  "SC-JPN-GAP28-000002": 3,
  "SC-JPN-GAP28-000003": 1,
  "SC-JPN-GAP28-000005": 3,
  "SC-JPN-GAP29-000001": 1,
  "SC-JPN-GAP29-000002": 1,
  "SC-JPN-GAP29-000003": 2,
  "SC-JPN-GAP29-000004": 3,
  "SC-JPN-GAP29-000005": 3,
  "SC-JPN-GAP29-000006": 1,
  "SC-JPN-GAP4-STD-000001": 3,
  "SC-JPN-GAP4-STD-000002": 3,
  "SC-JPN-GAP4-STD-000003": 1,
  "SC-JPN-GAP4-STD-000005": 2,
  "SC-JPN-GAP4-STD-000006": 2,
  "SC-JPN-GAP46-000001": 2,
  "SC-JPN-GAP46-000002": 2,
  "SC-JPN-GAP46-000003": 2,
  "SC-JPN-GAP46-000004": 2,
  "SC-JPN-GAP46-000005": 2,
  "SC-JPN-GAP46-000006": 2,
  "SC-JPN-GAP46-000007": 2,
  "SC-JPN-GAP46-000008": 2,
  "SC-JPN-GAP46-000009": 2,
  "SC-JPN-GAP46-000011": 2,
  "SC-JPN-GAP46-000015": 3,
  "SC-JPN-GAP46-000022": 2,
  "SC-JPN-GAP46-000024": 2,
  "SC-JPN-GAP46-000025": 3,
  "SC-JPN-GAP46-000036": 2,
  "SC-JPN-GAP46-000037": 2,
  "SC-JPN-GAP46-000038": 3,
  "SC-JPN-GAP46-000055": 1,
  "SC-JPN-GAP46-000057": 3,
  "SC-JPN-GAP46-000058": 2,
  "SC-JPN-GAP46-000061": 3,
  "SC-JPN-GAP46-000064": 1,
  "SC-JPN-GAP46-000066": 1,
  "SC-JPN-GAP46-000067": 2,
  "SC-JPN-GAP46-000070": 2,
  "SC-JPN-GAP46-000076": 1,
  "SC-JPN-GAP46-000077": 1,
  "SC-JPN-GAP46-000085": 1,
  "SC-JPN-GAP46-000089": 1,
  "SC-JPN-GAP46-000091": 1,
  "SC-JPN-GAP46-000092": 2,
  "SC-JPN-GAP46-000093": 1,
  "SC-JPN-GAP46-000094": 1,
  "SC-JPN-GAP46-000095": 1,
  "SC-JPN-GAP46-000108": 2,
  "SC-JPN-GAP46-000109": 2,
  "SC-JPN-GAP46-000110": 3,
  "SC-JPN-GAP46-000111": 3,
  "SC-JPN-GAP46-000112": 3,
  "SC-JPN-GAP46-000113": 3,
  "SC-JPN-GAP46-000114": 3,
  "SC-JPN-GAP46-000115": 2,
  "SC-JPN-GAP46-000116": 3,
  "SC-JPN-GAP46-000117": 2,
  "SC-JPN-GAP46-000118": 3,
  "SC-JPN-GAP46-000119": 3,
  "SC-JPN-GAP46-000120": 3,
  "SC-JPN-GAP47-000002": 3,
  "SC-JPN-GAP47-000003": 2,
  "SC-JPN-GAP47-000006": 2,
  "SC-JPN-GAP47-000007": 1,
  "SC-JPN-GAP47-000008": 2,
  "SC-JPN-GAP47-000010": 2,
  "SC-JPN-GAP47-000012": 2,
  "SC-JPN-GAP47-000013": 3,
  "SC-JPN-GAP47-000014": 1,
  "SC-JPN-GAP47-000016": 2,
  "SC-JPN-GAP47-000017": 2,
  "SC-JPN-GAP47-000018": 2,
  "SC-JPN-GAP47-000019": 3,
  "SC-JPN-GAP47-000020": 2,
  "SC-JPN-GAP47-000022": 2,
  "SC-JPN-GAP47-000023": 3,
  "SC-JPN-GAP47-000024": 3,
  "SC-JPN-GAP47-000025": 1,
  "SC-JPN-GAP47-000026": 2,
  "SC-JPN-GAP47-000027": 2,
  "SC-JPN-GAP47-000028": 2,
  "SC-JPN-GAP47-000029": 2,
  "SC-JPN-GAP47-000030": 2,
  "SC-JPN-GAP47-000031": 3,
  "SC-JPN-GAP47-000032": 2,
  "SC-JPN-GAP47-000033": 3,
  "SC-JPN-GAP47-000034": 3,
  "SC-JPN-GAP47-000035": 3,
  "SC-JPN-GAP47-000036": 2,
  "SC-JPN-GAP47-000037": 3,
  "SC-JPN-GAP47-000038": 3,
  "SC-JPN-GAP48-000001": 2,
  "SC-JPN-GAP48-000002": 3,
  "SC-JPN-GAP48-000005": 2,
  "SC-JPN-GAP48-000009": 3,
  "SC-JPN-GAP48-000010": 2,
  "SC-JPN-GAP48-000011": 2,
  "SC-JPN-GAP48-000012": 2,
  "SC-JPN-GAP48-000013": 1,
  "SC-JPN-GAP48-000015": 2,
  "SC-JPN-GAP48-000017": 3,
  "SC-JPN-GAP48-000018": 2,
  "SC-JPN-GAP48-000021": 2,
  "SC-JPN-GAP48-000022": 2,
  "SC-JPN-GAP48-000023": 1,
  "SC-JPN-GAP48-000024": 1,
  "SC-JPN-GAP48-000029": 2,
  "SC-JPN-GAP48-000030": 2,
  "SC-JPN-GAP48-000034": 2,
  "SC-JPN-GAP48-000035": 2,
  "SC-JPN-GAP48-000036": 2,
  "SC-JPN-GAP48-000038": 2,
  "SC-JPN-GAP48-000039": 2,
  "SC-JPN-GAP48-000071": 2,
  "SC-JPN-GAP48-000082": 2,
  "SC-JPN-GAP48-000091": 1,
  "SC-JPN-GAP48-000092": 3,
  "SC-JPN-GAP48-000093": 2,
  "SC-JPN-GAP48-000095": 2,
  "SC-JPN-GAP48-000096": 1,
  "SC-JPN-GAP48-000097": 2,
  "SC-JPN-GAP48-000098": 2,
  "SC-JPN-GAP48-000099": 2,
  "SC-JPN-GAP48-000100": 3,
  "SC-JPN-GAP48-000101": 2,
  "SC-JPN-GAP48-000102": 2,
  "SC-JPN-GAP48-000103": 3,
  "SC-JPN-GAP48-000106": 2,
  "SC-JPN-GAP48-000108": 3,
  "SC-JPN-GAP48-000109": 2,
  "SC-JPN-GAP48-000110": 2,
  "SC-JPN-GAP8-000005": 2,
  "SC-JPN-GAP8-000006": 2,
  "SC-JPN-GRA-000004": 3,
  "SC-JPN-GRA-000005": 2,
  "SC-JPN-GRA-000006": 2,
  "SC-JPN-GRA-000019": 1,
  "SC-JPN-GRA-000020": 1,
  "SC-JPN-GRA-000021": 3,
  "SC-JPN-GRA-000022": 3,
  "SC-JPN-GRA-000023": 1,
  "SC-JPN-GRA-000024": 1,
  "SC-JPN-GRA-000035": 1,
  "SC-JPN-GRA-000036": 1,
  "SC-JPN-GRA-000060": 1,
  "SC-JPN-GRA-000061": 1,
  "SC-JPN-GRA-000062": 1,
  "SC-JPN-GRA-000063": 1,
  "SC-JPN-GRA-000064": 2,
  "SC-JPN-GRA-000065": 1,
  "SC-JPN-GRA-000066": 1,
  "SC-JPN-GRA-000067": 1,
  "SC-JPN-GRA-000068": 3,
  "SC-JPN-GRA-000069": 3,
  "SC-JPN-GRA-000070": 2,
  "SC-JPN-GRA-000071": 1,
  "SC-JPN-GRA-000072": 1,
  "SC-JPN-GRA-000073": 2,
  "SC-JPN-GRA-000074": 2,
  "SC-JPN-GRA-000075": 2,
  "SC-JPN-GRA-000076": 2,
  "SC-JPN-GRA-000077": 2,
  "SC-JPN-GRA-000078": 2,
  "SC-JPN-GRA-000079": 2,
  "SC-JPN-GRA-000080": 2,
  "SC-JPN-GRA-000081": 2,
  "SC-JPN-GRA-000082": 2,
  "SC-JPN-GRA-000083": 2,
  "SC-JPN-GRA-000084": 2,
  "SC-JPN-GRA-000085": 2,
  "SC-JPN-GRA-GAP19-000001": 2,
  "SC-JPN-GRA-GAP19-000002": 1,
  "SC-JPN-GRA-GAP19-000003": 2,
  "SC-JPN-GRA-GAP19-000004": 2,
  "SC-JPN-GRA-GAP19-000005": 3,
  "SC-JPN-GRA-GAP19-000006": 2,
  "SC-JPN-GRA-GAP19-000010": 2,
  "SC-JPN-GRA-GAP19-000011": 3,
  "SC-JPN-GRAMB-20261205-001": 2,
  "SC-JPN-GRAMB-20261205-002": 2,
  "SC-JPN-GRAMB-20261205-003": 2,
  "SC-JPN-GRAMB-20261205-004": 2,
  "SC-JPN-GRAMB-20261205-005": 1,
  "SC-JPN-GRAMB-20261205-006": 1,
  "SC-JPN-GRAMB-20261205-007": 2,
  "SC-JPN-GRAMB-20261205-008": 2,
  "SC-JPN-GRAMB-20261205-009": 2,
  "SC-JPN-GRAMB-20261205-010": 2,
  "SC-JPN-GRAMB-20261205-011": 2,
  "SC-JPN-GRAMB-20261205-012": 3,
  "SC-JPN-GRAMB-20261205-013": 2,
  "SC-JPN-GRAMB-20261205-014": 2,
  "SC-JPN-GRAMB-20261205-015": 1,
  "SC-JPN-GRAMB-20261205-016": 2,
  "SC-JPN-GRAMB-20261205-017": 2,
  "SC-JPN-GRAMB-20261205-018": 2,
  "SC-JPN-GRAMB-20261205-019": 3,
  "SC-JPN-GRAMB-20261207-001": 3,
  "SC-JPN-GRAMB-20261207-002": 2,
  "SC-JPN-GRAMB-20261207-003": 2,
  "SC-JPN-HOM-20261205-001": 2,
  "SC-JPN-HOM-20261205-002": 2,
  "SC-JPN-HOM-20261205-003": 2,
  "SC-JPN-HOM-20261205-004": 2,
  "SC-JPN-HOM-20261205-005": 2,
  "SC-JPN-HOM-20261205-006": 2,
  "SC-JPN-HOM-20261205-007": 2,
  "SC-JPN-HOM-20261205-008": 2,
  "SC-JPN-HOM-20261205-009": 2,
  "SC-JPN-HOM-20261205-010": 2,
  "SC-JPN-HOM-20261205-011": 2,
  "SC-JPN-HOM-20261205-012": 2,
  "SC-JPN-HON-GAP19-000001": 3,
  "SC-JPN-HON-GAP19-000002": 2,
  "SC-JPN-HON-GAP19-000003": 2,
  "SC-JPN-HON-GAP19-000004": 2,
  "SC-JPN-HON-GAP19-000005": 2,
  "SC-JPN-HON-GAP19-000006": 3,
  "SC-JPN-HON-GAP19-000007": 2,
  "SC-JPN-HON-GAP19-000008": 3,
  "SC-JPN-IDI-000001": 2,
  "SC-JPN-IDI-000002": 1,
  "SC-JPN-IDI-000003": 1,
  "SC-JPN-IDI-000004": 1,
  "SC-JPN-IDI-000005": 1,
  "SC-JPN-IDI-000006": 1,
  "SC-JPN-IDI-000007": 2,
  "SC-JPN-IDI-000008": 1,
  "SC-JPN-IDI-000009": 3,
  "SC-JPN-IDI-000010": 2,
  "SC-JPN-IDI-000011": 2,
  "SC-JPN-IDI-000012": 1,
  "SC-JPN-IDI-000013": 1,
  "SC-JPN-IDI-000014": 2,
  "SC-JPN-IDI-000015": 1,
  "SC-JPN-IDI-000016": 2,
  "SC-JPN-IDI-000017": 3,
  "SC-JPN-IDI-000018": 1,
  "SC-JPN-IDI-000019": 2,
  "SC-JPN-IDI-000020": 2,
  "SC-JPN-KAN-000001": 1,
  "SC-JPN-KAN-000011": 1,
  "SC-JPN-KAN-000012": 1,
  "SC-JPN-KAN-20261206-001": 2,
  "SC-JPN-KAN-FRQ-000001": 2,
  "SC-JPN-KAN-FRQ-000002": 3,
  "SC-JPN-KAN-FRQ-000003": 2,
  "SC-JPN-KAN-FRQ-000004": 2,
  "SC-JPN-KAN-FRQ-000005": 1,
  "SC-JPN-KAN-FRQ-000006": 2,
  "SC-JPN-KAN-FRQ-000007": 3,
  "SC-JPN-KAN-FRQ-000008": 2,
  "SC-JPN-KAN-FRQ-000009": 2,
  "SC-JPN-KAN-FRQ-000010": 3,
  "SC-JPN-KAN-FRQ-000011": 2,
  "SC-JPN-KAN-FRQ-000012": 3,
  "SC-JPN-KAN-FRQ-000013": 2,
  "SC-JPN-KAN-FRQ-000014": 3,
  "SC-JPN-KAN-FRQ-000015": 2,
  "SC-JPN-KAN-FRQ-000016": 1,
  "SC-JPN-KAN-FRQ-000017": 2,
  "SC-JPN-KAN-FRQ-000018": 3,
  "SC-JPN-KAN-FRQ-000019": 3,
  "SC-JPN-KAN-FRQ-000020": 3,
  "SC-JPN-KAN-FRQ-000021": 3,
  "SC-JPN-KAN-FRQ-000022": 2,
  "SC-JPN-KAN-FRQ-000023": 2,
  "SC-JPN-KAN-FRQ-000024": 2,
  "SC-JPN-KAN-FRQ-000025": 3,
  "SC-JPN-KAN-FRQ-000026": 2,
  "SC-JPN-KAN-FRQ-000027": 1,
  "SC-JPN-KAN-FRQ-000028": 1,
  "SC-JPN-KAN-FRQ-000029": 2,
  "SC-JPN-KAN-FRQ-000030": 1,
  "SC-JPN-KAN-FRQ-000031": 1,
  "SC-JPN-KAN-FRQ-000032": 1,
  "SC-JPN-KAN-FRQ-000033": 2,
  "SC-JPN-KAN-FRQ-000034": 2,
  "SC-JPN-KAN-FRQ-000035": 1,
  "SC-JPN-KAN-FRQ-000036": 1,
  "SC-JPN-KAN-FRQ-000037": 1,
  "SC-JPN-KAN-FRQ-000038": 1,
  "SC-JPN-KAN-FRQ-000039": 1,
  "SC-JPN-KAN-FRQ-000040": 2,
  "SC-JPN-KAN-FRQ-000041": 3,
  "SC-JPN-KAN-FRQ-000042": 2,
  "SC-JPN-KAN-FRQ-000043": 2,
  "SC-JPN-KAN-FRQ-000044": 1,
  "SC-JPN-KAN-FRQ-000045": 2,
  "SC-JPN-KAN-FRQ-000046": 1,
  "SC-JPN-KAN-FRQ-000047": 1,
  "SC-JPN-KAN-FRQ-000048": 1,
  "SC-JPN-KAN-FRQ-000050": 1,
  "SC-JPN-KAN-GAP20-000001": 1,
  "SC-JPN-KAN-GAP20-000002": 3,
  "SC-JPN-KAN-GAP20-000006": 2,
  "SC-JPN-KAN-GAP20-000008": 2,
  "SC-JPN-KAN-GAP20-000009": 2,
  "SC-JPN-KAN-GAP20-000010": 3,
  "SC-JPN-KAN-GAP20-000012": 2,
  "SC-JPN-KAN-GAP20-000013": 2,
  "SC-JPN-KAN-GAP20-000014": 2,
  "SC-JPN-KAN-GAP20-000015": 1,
  "SC-JPN-KAN-GAP20-000016": 3,
  "SC-JPN-KAN-GAP20-000017": 3,
  "SC-JPN-KAN-GAP20-000019": 2,
  "SC-JPN-KAN-GAP20-000020": 1,
  "SC-JPN-KAN-GAP20-000021": 2,
  "SC-JPN-KAN-GAP20-000022": 3,
  "SC-JPN-KAN-GAP20-000024": 1,
  "SC-JPN-KAN-GAP20-000025": 1,
  "SC-JPN-KAN-GAP20-000026": 1,
  "SC-JPN-KAN-GAP20-000027": 2,
  "SC-JPN-KAN-GAP20-000028": 2,
  "SC-JPN-KAN-GAP20-000029": 1,
  "SC-JPN-KAN-GAP20-000030": 2,
  "SC-JPN-KAN-GAP20-000031": 2,
  "SC-JPN-KAN-GAP20-000032": 3,
  "SC-JPN-KAN-GAP20-000033": 2,
  "SC-JPN-KAN-GAP20-000034": 2,
  "SC-JPN-KAN-GAP20-000035": 1,
  "SC-JPN-KAN-GAP20-000036": 2,
  "SC-JPN-KAN-GAP20-000037": 2,
  "SC-JPN-KAN-GAP20-000038": 1,
  "SC-JPN-KAN-GAP20-000039": 2,
  "SC-JPN-KAN-GAP20-000040": 3,
  "SC-JPN-KAN-GAP21-000001": 1,
  "SC-JPN-KAN-GAP21-000002": 2,
  "SC-JPN-KAN-GAP21-000003": 1,
  "SC-JPN-KAN-GAP21-000004": 1,
  "SC-JPN-KAN-GAP21-000005": 2,
  "SC-JPN-KAN-GAP21-000007": 2,
  "SC-JPN-KAN-GAP21-000008": 3,
  "SC-JPN-KAN-GAP21-000009": 1,
  "SC-JPN-KAN-GAP21-000010": 2,
  "SC-JPN-KAN-GAP21-000012": 1,
  "SC-JPN-KAN-GAP21-000013": 2,
  "SC-JPN-KAN-GAP21-000014": 1,
  "SC-JPN-KAN-GAP21-000015": 2,
  "SC-JPN-KAN-GAP21-000016": 2,
  "SC-JPN-KAN-GAP21-000017": 2,
  "SC-JPN-KAN-GAP21-000018": 3,
  "SC-JPN-KAN-GAP21-000019": 1,
  "SC-JPN-KAN-GAP21-000020": 1,
  "SC-JPN-KAN-GAP21-000022": 2,
  "SC-JPN-KAN-GAP21-000023": 2,
  "SC-JPN-KAN-GAP21-000024": 2,
  "SC-JPN-KAN-GAP21-000025": 1,
  "SC-JPN-KAN-GAP21-000027": 1,
  "SC-JPN-KAN-GAP21-000028": 1,
  "SC-JPN-KAN-GAP21-000030": 2,
  "SC-JPN-KAN-GAP21-000032": 1,
  "SC-JPN-KAN-GAP21-000033": 2,
  "SC-JPN-KAN-GAP21-000034": 2,
  "SC-JPN-KAN-GAP21-000035": 2,
  "SC-JPN-KAN-GAP21-000036": 2,
  "SC-JPN-KAN-GAP21-000037": 3,
  "SC-JPN-KAN-GAP21-000038": 1,
  "SC-JPN-KAN-GAP21-000039": 3,
  "SC-JPN-KAN-GAP21-000040": 2,
  "SC-JPN-KAN-PAST-000001": 1,
  "SC-JPN-KAN-PAST-000002": 1,
  "SC-JPN-KAN-PAST-000003": 1,
  "SC-JPN-KAN-PAST-000004": 1,
  "SC-JPN-KAN-PAST-000005": 1,
  "SC-JPN-KAN-PAST-000006": 1,
  "SC-JPN-KAN-PAST-000007": 1,
  "SC-JPN-KAN-PAST-000008": 3,
  "SC-JPN-KAN-PAST-000009": 2,
  "SC-JPN-KAN-PAST-000010": 1,
  "SC-JPN-KAN-PAST-000011": 1,
  "SC-JPN-KAN-PAST-000012": 2,
  "SC-JPN-KAN-PAST-000013": 2,
  "SC-JPN-KAN-PAST-000014": 1,
  "SC-JPN-KAN-PAST-000015": 2,
  "SC-JPN-KAN-PAST-000016": 2,
  "SC-JPN-KAN-PAST-000017": 3,
  "SC-JPN-KAN-PAST-000018": 1,
  "SC-JPN-KAN-PAST-000019": 1,
  "SC-JPN-KAN-PAST-000020": 2,
  "SC-JPN-KAN-PAST-000021": 2,
  "SC-JPN-KAN-PAST-000022": 1,
  "SC-JPN-KAN-PAST-000023": 2,
  "SC-JPN-KAN-PAST-000024": 3,
  "SC-JPN-KAN-PAST-000025": 2,
  "SC-JPN-KAN-PAST-000026": 2,
  "SC-JPN-KAN-PAST-000027": 3,
  "SC-JPN-KAN-PAST-000028": 2,
  "SC-JPN-KAN-PAST-000029": 2,
  "SC-JPN-KAN-PAST-000030": 3,
  "SC-JPN-KANB-20261205-001": 2,
  "SC-JPN-KANB-20261205-002": 2,
  "SC-JPN-KANB-20261205-003": 3,
  "SC-JPN-KANB-20261205-004": 3,
  "SC-JPN-KANB-20261205-005": 1,
  "SC-JPN-KANB-20261205-006": 1,
  "SC-JPN-KANB-20261205-007": 2,
  "SC-JPN-KANB-20261205-008": 2,
  "SC-JPN-KANB-20261205-009": 2,
  "SC-JPN-KANB-20261205-010": 1,
  "SC-JPN-KANB-20261205-011": 2,
  "SC-JPN-KANB-20261205-012": 2,
  "SC-JPN-KANB-20261205-013": 2,
  "SC-JPN-KANB-20261205-014": 1,
  "SC-JPN-KANB-20261205-015": 3,
  "SC-JPN-KANB-20261205-016": 2,
  "SC-JPN-KANB-20261205-017": 2,
  "SC-JPN-KANB-20261205-018": 2,
  "SC-JPN-KANB-20261205-019": 3,
  "SC-JPN-KANB-20261205-020": 2,
  "SC-JPN-KANB-20261205-021": 2,
  "SC-JPN-KOB-20261205-001": 2,
  "SC-JPN-KOB-20261205-002": 2,
  "SC-JPN-KOB-20261205-003": 2,
  "SC-JPN-KOB-20261205-004": 2,
  "SC-JPN-KOB-20261205-005": 2,
  "SC-JPN-KOB-20261205-006": 2,
  "SC-JPN-KOB-20261205-007": 2,
  "SC-JPN-KOB-20261205-008": 2,
  "SC-JPN-KOB-20261205-009": 2,
  "SC-JPN-KOB-20261205-010": 2,
  "SC-JPN-KOB-20261205-011": 2,
  "SC-JPN-KOB-20261205-012": 2,
  "SC-JPN-KOB-20261205-013": 2,
  "SC-JPN-KOB-20261205-014": 2,
  "SC-JPN-KOB-20261205-015": 3,
  "SC-JPN-KOB-20261205-016": 3,
  "SC-JPN-KOB-20261205-017": 3,
  "SC-JPN-KOB-20261205-018": 3,
  "SC-JPN-KOB-20261205-019": 3,
  "SC-JPN-KOB-20261205-020": 3,
  "SC-JPN-KOB-20261205-021": 3,
  "SC-JPN-KOBGRAM-20261205-001": 2,
  "SC-JPN-KOBGRAM-20261205-002": 2,
  "SC-JPN-KOBGRAM-20261205-003": 2,
  "SC-JPN-KOBGRAM-20261205-004": 2,
  "SC-JPN-KOBGRAM-20261205-005": 2,
  "SC-JPN-KOBGRAM-20261205-006": 2,
  "SC-JPN-KOBGRAM-20261205-007": 2,
  "SC-JPN-KOBGRAM-20261205-008": 2,
  "SC-JPN-KOBGRAM-20261205-009": 2,
  "SC-JPN-KOBGRAM-20261205-010": 2,
  "SC-JPN-KOBGRAM-20261205-011": 2,
  "SC-JPN-KOBGRAM-20261205-012": 2,
  "SC-JPN-KOBGRAM-20261205-013": 2,
  "SC-JPN-KOBGRAM-20261205-014": 2,
  "SC-JPN-KOBGRAM-20261205-015": 2,
  "SC-JPN-KOBGRAM-20261205-016": 2,
  "SC-JPN-KOBGRAM-20261205-017": 2,
  "SC-JPN-KOBGRAM-20261205-018": 2,
  "SC-JPN-KOBGRAM-20261205-019": 2,
  "SC-JPN-KOBGRAM-20261205-020": 2,
  "SC-JPN-KOBGRAM-20261205-021": 2,
  "SC-JPN-KOBGRAM-20261205-022": 2,
  "SC-JPN-KOBGRAM-20261205-023": 3,
  "SC-JPN-KOBGRAM-20261205-024": 2,
  "SC-JPN-KOBGRAM-20261205-025": 2,
  "SC-JPN-KOBGRAM-20261205-026": 2,
  "SC-JPN-KOBGRAM-20261205-027": 2,
  "SC-JPN-KOBGRAM-20261205-028": 2,
  "SC-JPN-KOBGRAM-20261205-029": 2,
  "SC-JPN-KOBGRAM-20261205-030": 3,
  "SC-JPN-KOBREAD-20261205-001": 3,
  "SC-JPN-KOBREAD-20261205-002": 3,
  "SC-JPN-KOBREAD-20261205-003": 3,
  "SC-JPN-KOBREAD-20261205-004": 3,
  "SC-JPN-KOBREAD-20261205-005": 3,
  "SC-JPN-KOBREAD-20261205-006": 3,
  "SC-JPN-KOBREAD-20261205-007": 3,
  "SC-JPN-KOBREAD-20261205-008": 3,
  "SC-JPN-KOBREAD-20261205-009": 3,
  "SC-JPN-KOBREAD-20261205-010": 3,
  "SC-JPN-KOBREAD-20261205-011": 3,
  "SC-JPN-KOBREAD-20261205-012": 3,
  "SC-JPN-KOBREAD-20261205-013": 3,
  "SC-JPN-KOBREAD-20261205-014": 3,
  "SC-JPN-KOBREAD-20261205-015": 3,
  "SC-JPN-KOBREAD-20261205-016": 3,
  "SC-JPN-KOBREAD-20261205-017": 3,
  "SC-JPN-KOBREAD-20261205-018": 3,
  "SC-JPN-KOBREAD-20261205-019": 3,
  "SC-JPN-KOBREAD-20261205-020": 3,
  "SC-JPN-KOBREAD-20261205-021": 3,
  "SC-JPN-KOBREAD-20261205-022": 3,
  "SC-JPN-KOBREAD-20261205-023": 3,
  "SC-JPN-KOBREAD-20261205-024": 3,
  "SC-JPN-KOBREAD-20261205-025": 3,
  "SC-JPN-KOBREAD-20261205-026": 3,
  "SC-JPN-KOBREAD-20261205-027": 3,
  "SC-JPN-KOBREAD-20261205-028": 3,
  "SC-JPN-KOBVOC-20261205-001": 2,
  "SC-JPN-KOBVOC-20261205-002": 2,
  "SC-JPN-KOBVOC-20261205-003": 2,
  "SC-JPN-KOBVOC-20261205-004": 2,
  "SC-JPN-KOBVOC-20261205-005": 2,
  "SC-JPN-KOBVOC-20261205-006": 2,
  "SC-JPN-KOBVOC-20261205-007": 3,
  "SC-JPN-KOBVOC-20261205-008": 3,
  "SC-JPN-KOBVOC-20261205-009": 3,
  "SC-JPN-KOBVOC-20261206-001": 3,
  "SC-JPN-KOBVOC-20261206-002": 2,
  "SC-JPN-KOBVOC-20261206-003": 2,
  "SC-JPN-KOBVOC-20261206-004": 3,
  "SC-JPN-KOBVOC-20261206-005": 2,
  "SC-JPN-KOBVOC-20261206-006": 2,
  "SC-JPN-KOBVOC-20261206-007": 3,
  "SC-JPN-KOBVOC-20261206-008": 2,
  "SC-JPN-KOBVOC-20261206-009": 2,
  "SC-JPN-KOBVOC-20261206-010": 3,
  "SC-JPN-KOBVOC-20261206-011": 2,
  "SC-JPN-KOBVOC-20261206-012": 2,
  "SC-JPN-KOBVOC-20261206-013": 3,
  "SC-JPN-KOBVOC-20261206-014": 2,
  "SC-JPN-KOBVOC-20261206-015": 2,
  "SC-JPN-KOBVOC-20261206-016": 3,
  "SC-JPN-KOBVOC-20261206-017": 2,
  "SC-JPN-KOBVOC-20261206-018": 2,
  "SC-JPN-KOT-000001": 3,
  "SC-JPN-KOT-000002": 1,
  "SC-JPN-KOT-000003": 1,
  "SC-JPN-KOT-000004": 1,
  "SC-JPN-KOT-000005": 1,
  "SC-JPN-KOT-000006": 2,
  "SC-JPN-KOT-000007": 3,
  "SC-JPN-KOT-000008": 1,
  "SC-JPN-KOT-000009": 1,
  "SC-JPN-KOT-000010": 1,
  "SC-JPN-KOT-000011": 2,
  "SC-JPN-KOT-000012": 1,
  "SC-JPN-KOT-000014": 2,
  "SC-JPN-KOT-000015": 2,
  "SC-JPN-KOT-000016": 2,
  "SC-JPN-KOT-000017": 2,
  "SC-JPN-KOT-000018": 2,
  "SC-JPN-KOT-000019": 2,
  "SC-JPN-KOT-000020": 2,
  "SC-JPN-KOT-000021": 2,
  "SC-JPN-KOT-000022": 2,
  "SC-JPN-KOT-000023": 2,
  "SC-JPN-KOT-000024": 2,
  "SC-JPN-KOT-000025": 2,
  "SC-JPN-KOT-000026": 2,
  "SC-JPN-KOT-000027": 2,
  "SC-JPN-KOT-000028": 2,
  "SC-JPN-KOT-000029": 2,
  "SC-JPN-KOT-000030": 1,
  "SC-JPN-KOT-000031": 3,
  "SC-JPN-KOT-20261206-001": 2,
  "SC-JPN-KOT-20261206-002": 3,
  "SC-JPN-KOT-20261206-003": 2,
  "SC-JPN-KOT-20261206-004": 3,
  "SC-JPN-KOT-20261206-005": 2,
  "SC-JPN-KOT-20261208-001": 3,
  "SC-JPN-KOT-20261208-002": 2,
  "SC-JPN-KOT-20261208-003": 2,
  "SC-JPN-KOT-20261208-004": 2,
  "SC-JPN-KUN-20261205-001": 2,
  "SC-JPN-KUN-20261205-002": 3,
  "SC-JPN-KUN-20261205-003": 2,
  "SC-JPN-KUN-20261205-004": 3,
  "SC-JPN-KUN-20261205-005": 2,
  "SC-JPN-KUN-20261205-006": 3,
  "SC-JPN-KUN-20261205-007": 2,
  "SC-JPN-KUN-20261205-008": 2,
  "SC-JPN-KUN-20261205-009": 3,
  "SC-JPN-KUN-20261205-010": 2,
  "SC-JPN-KUN-20261205-011": 2,
  "SC-JPN-KUN-20261205-012": 3,
  "SC-JPN-KUN-20261205-013": 2,
  "SC-JPN-KUN-20261205-014": 3,
  "SC-JPN-KUN-20261205-015": 2,
  "SC-JPN-KUN-20261205-016": 2,
  "SC-JPN-KUN-20261205-017": 2,
  "SC-JPN-KUN-20261205-018": 3,
  "SC-JPN-KUN-20261205-019": 3,
  "SC-JPN-KUN-20261205-020": 3,
  "SC-JPN-KUN-20261205-021": 2,
  "SC-JPN-KUN-20261205-022": 2,
  "SC-JPN-KUN-20261205-023": 2,
  "SC-JPN-KUN-20261205-024": 2,
  "SC-JPN-KUN-20261205-025": 1,
  "SC-JPN-KUN-20261205-026": 3,
  "SC-JPN-KUN-20261205-027": 3,
  "SC-JPN-LAG-000001": 1,
  "SC-JPN-LAG-000002": 1,
  "SC-JPN-LAG-000003": 2,
  "SC-JPN-LAG-000004": 1,
  "SC-JPN-LAG-000005": 2,
  "SC-JPN-LAG-000006": 1,
  "SC-JPN-LAG-000007": 3,
  "SC-JPN-LAG-000008": 2,
  "SC-JPN-LAG-000009": 3,
  "SC-JPN-LAG-000010": 2,
  "SC-JPN-LAG-000011": 2,
  "SC-JPN-LAG-000013": 1,
  "SC-JPN-LAG-000021": 1,
  "SC-JPN-LAG-000022": 1,
  "SC-JPN-LAG-000024": 2,
  "SC-JPN-LAG-000025": 3,
  "SC-JPN-LAG-000027": 3,
  "SC-JPN-LAG-000028": 2,
  "SC-JPN-LIT-000006": 1,
  "SC-JPN-LIT-000007": 3,
  "SC-JPN-NOVB-20261205-001": 2,
  "SC-JPN-NOVB-20261205-002": 2,
  "SC-JPN-NOVB-20261205-003": 2,
  "SC-JPN-NOVB-20261205-004": 2,
  "SC-JPN-NOVB-20261205-005": 2,
  "SC-JPN-NOVB-20261205-006": 2,
  "SC-JPN-NOVB-20261205-007": 3,
  "SC-JPN-NOVB-20261205-008": 2,
  "SC-JPN-NOVB-20261205-009": 2,
  "SC-JPN-NOVB-20261205-010": 2,
  "SC-JPN-NOVB-20261205-011": 2,
  "SC-JPN-NOVB-20261205-012": 2,
  "SC-JPN-NOVB-20261205-013": 3,
  "SC-JPN-NOVB-20261205-014": 2,
  "SC-JPN-NOVB-20261205-015": 3,
  "SC-JPN-NOVB-20261205-016": 2,
  "SC-JPN-NOVB-20261205-017": 2,
  "SC-JPN-NOVB-20261205-018": 2,
  "SC-JPN-NOVB-20261205-019": 2,
  "SC-JPN-NOVB-20261205-020": 2,
  "SC-JPN-NOVB-20261205-021": 3,
  "SC-JPN-NOVB-20261205-022": 2,
  "SC-JPN-NOVB-20261205-023": 2,
  "SC-JPN-NOVB-20261205-024": 3,
  "SC-JPN-NOVB-20261205-025": 3,
  "SC-JPN-NOVB-20261205-026": 3,
  "SC-JPN-POEB-20261205-001": 1,
  "SC-JPN-POEB-20261205-002": 1,
  "SC-JPN-POEB-20261205-003": 1,
  "SC-JPN-POEB-20261205-004": 1,
  "SC-JPN-POEB-20261205-005": 1,
  "SC-JPN-POEB-20261205-006": 2,
  "SC-JPN-POEB-20261205-007": 1,
  "SC-JPN-POEB-20261205-008": 1,
  "SC-JPN-POEB-20261205-009": 1,
  "SC-JPN-POEB-20261205-010": 2,
  "SC-JPN-POEB-20261205-011": 2,
  "SC-JPN-POEB-20261205-012": 2,
  "SC-JPN-POEB-20261205-013": 2,
  "SC-JPN-POEB-20261205-014": 1,
  "SC-JPN-POEB-20261205-015": 2,
  "SC-JPN-POEB-20261205-016": 1,
  "SC-JPN-POEB-20261205-017": 2,
  "SC-JPN-POEB-20261205-018": 1,
  "SC-JPN-POEB-20261205-019": 2,
  "SC-JPN-POEB-20261205-020": 2,
  "SC-JPN-POEB-20261205-021": 3,
  "SC-JPN-POEB-20261205-022": 2,
  "SC-JPN-POEB-20261205-023": 3,
  "SC-JPN-POEB-20261205-024": 2,
  "SC-JPN-POEB-20261205-025": 3,
  "SC-JPN-POEB-20261205-026": 3,
  "SC-JPN-POS-20261205-001": 2,
  "SC-JPN-POS-20261205-002": 2,
  "SC-JPN-POS-20261205-003": 2,
  "SC-JPN-POS-20261205-004": 2,
  "SC-JPN-POS-20261205-005": 2,
  "SC-JPN-POS-20261205-006": 2,
  "SC-JPN-POS-20261205-007": 2,
  "SC-JPN-POS-20261205-008": 2,
  "SC-JPN-POS-20261205-009": 3,
  "SC-JPN-POS-20261205-010": 3,
  "SC-JPN-POS-20261205-011": 3,
  "SC-JPN-POS-20261205-012": 3,
  "SC-JPN-POS-20261205-013": 3,
  "SC-JPN-POS-20261205-014": 3,
  "SC-JPN-POS-20261205-015": 3,
  "SC-JPN-POS-20261205-016": 3,
  "SC-JPN-PRI60-000001": 1,
  "SC-JPN-PRI61-000001": 2,
  "SC-JPN-PRI62-000001": 2,
  "SC-JPN-PRI63-000001": 2,
  "SC-JPN-PRI64-000001": 1,
  "SC-JPN-PRI66-000001": 2,
  "SC-JPN-PRI67-000001": 2,
  "SC-JPN-PRI70-000001": 1,
  "SC-JPN-PRI71-000001": 2,
  "SC-JPN-PRI72-000001": 1,
  "SC-JPN-PRI73-000001": 2,
  "SC-JPN-PRI75-000001": 2,
  "SC-JPN-PRI76-000001": 3,
  "SC-JPN-PRO-000001": 1,
  "SC-JPN-PRO-000002": 1,
  "SC-JPN-PRO-000003": 1,
  "SC-JPN-PRO-000004": 1,
  "SC-JPN-PRO-000005": 1,
  "SC-JPN-PRO-000006": 2,
  "SC-JPN-PRO-000007": 2,
  "SC-JPN-PRO-000008": 1,
  "SC-JPN-PRO-000009": 2,
  "SC-JPN-PRO-000010": 3,
  "SC-JPN-PRO-000011": 3,
  "SC-JPN-PRO-000012": 1,
  "SC-JPN-PRO-000013": 1,
  "SC-JPN-PRO-000014": 2,
  "SC-JPN-PRO-000015": 2,
  "SC-JPN-PRO-000016": 1,
  "SC-JPN-PRO-000017": 3,
  "SC-JPN-PRO-000018": 1,
  "SC-JPN-PRO-000019": 2,
  "SC-JPN-PRO-000020": 2,
  "SC-JPN-PRO-20261206-001": 2,
  "SC-JPN-PRO-20261206-002": 1,
  "SC-JPN-PRO-20261206-003": 1,
  "SC-JPN-PRO-20261206-004": 2,
  "SC-JPN-R2-20261206-001": 2,
  "SC-JPN-R2-20261206-002": 2,
  "SC-JPN-R2-20261206-003": 1,
  "SC-JPN-REA-000008": 3,
  "SC-JPN-REA-000009": 3,
  "SC-JPN-REA-000010": 3,
  "SC-JPN-REA-000031": 1,
  "SC-JPN-REA-000032": 1,
  "SC-JPN-REA-000033": 1,
  "SC-JPN-REA-000034": 1,
  "SC-JPN-REA-000051": 1,
  "SC-JPN-REA-000052": 2,
  "SC-JPN-REA-000053": 1,
  "SC-JPN-REA-000054": 1,
  "SC-JPN-REA-000059": 1,
  "SC-JPN-REA-000060": 1,
  "SC-JPN-REA-000061": 2,
  "SC-JPN-REA-000062": 1,
  "SC-JPN-REA-000063": 1,
  "SC-JPN-REA-000064": 1,
  "SC-JPN-REA-000065": 2,
  "SC-JPN-REA-000066": 3,
  "SC-JPN-REA-000067": 3,
  "SC-JPN-REA-000068": 3,
  "SC-JPN-REA-000069": 2,
  "SC-JPN-REA-000070": 1,
  "SC-JPN-REA-000071": 3,
  "SC-JPN-REA-000072": 1,
  "SC-JPN-REA-000073": 1,
  "SC-JPN-REA-000074": 3,
  "SC-JPN-REA-000075": 3,
  "SC-JPN-REA-000076": 1,
  "SC-JPN-REA-000077": 3,
  "SC-JPN-READ-20261205-001": 3,
  "SC-JPN-READ-20261205-002": 2,
  "SC-JPN-READ-20261205-003": 3,
  "SC-JPN-READ-20261205-004": 3,
  "SC-JPN-READ-20261205-005": 2,
  "SC-JPN-READ-20261205-006": 2,
  "SC-JPN-READ-20261205-007": 3,
  "SC-JPN-READ-20261205-008": 2,
  "SC-JPN-READ-20261205-009": 2,
  "SC-JPN-READ-20261205-010": 1,
  "SC-JPN-READ-20261205-011": 3,
  "SC-JPN-READB-20261207-001": 3,
  "SC-JPN-READB-20261207-002": 2,
  "SC-JPN-READB-20261207-003": 3,
  "SC-JPN-READB-20261207-004": 2,
  "SC-JPN-READB-20261207-005": 2,
  "SC-JPN-READB-20261207-006": 3,
  "SC-JPN-READB-20261207-007": 2,
  "SC-JPN-READB-20261207-008": 3,
  "SC-JPN-REASON-20261205-001": 3,
  "SC-JPN-REASON-20261205-002": 3,
  "SC-JPN-REASON-20261205-003": 3,
  "SC-JPN-REASON-20261205-004": 3,
  "SC-JPN-REASON-20261205-005": 3,
  "SC-JPN-REASON-20261205-006": 3,
  "SC-JPN-REASON-20261205-007": 3,
  "SC-JPN-REASON-20261205-008": 3,
  "SC-JPN-REASON-20261205-009": 3,
  "SC-JPN-REASON-20261205-010": 3,
  "SC-JPN-REASON-20261205-011": 3,
  "SC-JPN-REASON-20261205-012": 3,
  "SC-JPN-REASON-20261205-013": 3,
  "SC-JPN-REASON-20261205-014": 3,
  "SC-JPN-REASON-20261205-015": 3,
  "SC-JPN-REASON-20261205-016": 3,
  "SC-JPN-REASON-20261205-017": 3,
  "SC-JPN-REASON-20261205-018": 3,
  "SC-JPN-REASON-20261205-019": 3,
  "SC-JPN-REASON-20261205-020": 3,
  "SC-JPN-REASON-20261205-021": 3,
  "SC-JPN-REASON-20261205-022": 3,
  "SC-JPN-REASON-20261205-023": 3,
  "SC-JPN-REASON-20261205-024": 3,
  "SC-JPN-REASON-20261205-025": 3,
  "SC-JPN-REASON-20261205-026": 3,
  "SC-JPN-REASON-20261205-027": 3,
  "SC-JPN-REASON-20261205-028": 3,
  "SC-JPN-RVOC-20261205-001": 3,
  "SC-JPN-RVOC-20261205-002": 3,
  "SC-JPN-RVOC-20261205-003": 3,
  "SC-JPN-RVOC-20261205-004": 2,
  "SC-JPN-RVOC-20261205-005": 3,
  "SC-JPN-RVOC-20261205-006": 3,
  "SC-JPN-RVOC-20261205-007": 2,
  "SC-JPN-RVOC-20261205-008": 2,
  "SC-JPN-RVOC-20261205-009": 2,
  "SC-JPN-RVOC-20261205-010": 2,
  "SC-JPN-RVOC-20261205-011": 2,
  "SC-JPN-RVOC-20261205-012": 3,
  "SC-JPN-RVOC-20261205-013": 2,
  "SC-JPN-SENT-20261206-001": 2,
  "SC-JPN-SENT-20261206-002": 2,
  "SC-JPN-SENT-20261206-003": 3,
  "SC-JPN-SENT-20261206-004": 2,
  "SC-JPN-STRUCT-20261206-001": 3,
  "SC-JPN-STRUCT-20261206-002": 2,
  "SC-JPN-STRUCT-20261206-003": 2,
  "SC-JPN-STRUCT-20261206-004": 2,
  "SC-JPN-STRUCT-20261206-005": 3,
  "SC-JPN-STRUCT-20261206-006": 2,
  "SC-JPN-STRUCT-20261206-007": 2,
  "SC-JPN-STRUCT-20261206-008": 3,
  "SC-JPN-STRUCT-20261206-009": 2,
  "SC-JPN-STRUCT-20261206-010": 2,
  "SC-JPN-STRUCT-20261206-011": 2,
  "SC-JPN-STRUCT-20261206-012": 2,
  "SC-JPN-STRUCT-20261206-013": 3,
  "SC-JPN-STRUCT-20261206-014": 2,
  "SC-JPN-STRUCT-20261206-015": 2,
  "SC-JPN-STRUCT-20261206-016": 3,
  "SC-JPN-STRUCT-20261206-017": 2,
  "SC-JPN-STRUCT-20261206-018": 2,
  "SC-JPN-STRUCT-20261206-019": 2,
  "SC-JPN-STRUCT-20261206-020": 3,
  "SC-JPN-STRUCT-20261206-021": 2,
  "SC-JPN-STRUCT-20261206-022": 3,
  "SC-JPN-STRUCT-20261206-023": 3,
  "SC-JPN-STRUCT-20261206-024": 3,
  "SC-JPN-STRUCT-20261206-025": 3,
  "SC-JPN-STRUCT-20261206-026": 2,
  "SC-JPN-STRUCT-20261206-027": 3,
  "SC-JPN-STRUCT-20261206-028": 3,
  "SC-JPN-SUMB-20261205-001": 2,
  "SC-JPN-SUMB-20261205-002": 2,
  "SC-JPN-SUMB-20261205-003": 2,
  "SC-JPN-SUMB-20261205-004": 3,
  "SC-JPN-SUMB-20261205-005": 2,
  "SC-JPN-SUMB-20261205-006": 3,
  "SC-JPN-SUMB-20261205-007": 2,
  "SC-JPN-SUMB-20261205-008": 3,
  "SC-JPN-SUMB-20261205-009": 2,
  "SC-JPN-SUMB-20261205-010": 1,
  "SC-JPN-SUMB-20261205-011": 2,
  "SC-JPN-SUMB-20261205-012": 2,
  "SC-JPN-SUMB-20261205-013": 2,
  "SC-JPN-SUMB-20261205-014": 3,
  "SC-JPN-SUMB-20261205-015": 3,
  "SC-JPN-SUMB-20261205-016": 2,
  "SC-JPN-SUMB-20261205-017": 2,
  "SC-JPN-SYN-000001": 1,
  "SC-JPN-SYN-000002": 1,
  "SC-JPN-SYN-000003": 3,
  "SC-JPN-SYN-000004": 1,
  "SC-JPN-SYN-000005": 2,
  "SC-JPN-SYN-000006": 1,
  "SC-JPN-SYN-000007": 2,
  "SC-JPN-SYN-000008": 2,
  "SC-JPN-SYN-000009": 2,
  "SC-JPN-SYN-000010": 2,
  "SC-JPN-SYN-000011": 1,
  "SC-JPN-SYN-000013": 1,
  "SC-JPN-SYN-000014": 1,
  "SC-JPN-SYN-000015": 1,
  "SC-JPN-SYN-000016": 1,
  "SC-JPN-SYN-000017": 1,
  "SC-JPN-SYN-000018": 1,
  "SC-JPN-SYN-000019": 1,
  "SC-JPN-SYN-000020": 1,
  "SC-JPN-SYN-000021": 2,
  "SC-JPN-SYN-000022": 2,
  "SC-JPN-SYN-000023": 2,
  "SC-JPN-SYN-000024": 2,
  "SC-JPN-SYN-000025": 2,
  "SC-JPN-SYN-000026": 2,
  "SC-JPN-SYN-000027": 2,
  "SC-JPN-SYN-000028": 2,
  "SC-JPN-SYN-000029": 2,
  "SC-JPN-SYN-000030": 2,
  "SC-JPN-SYN-000031": 2,
  "SC-JPN-SYN-000032": 2,
  "SC-JPN-VOC-000013": 1,
  "SC-JPN-VOC-000014": 1,
  "SC-JPN-VOC-000015": 1,
  "SC-JPN-VOC-000016": 1,
  "SC-JPN-VOC-000017": 1,
  "SC-JPN-VOC-000018": 1,
  "SC-JPN-VOC-000037": 1,
  "SC-JPN-VOC-000038": 2,
  "SC-JPN-VOC-GAP19-000003": 2,
  "SC-JPN-VOC-GAP19-000005": 2,
  "SC-JPN-VOC-GAP19-000013": 2,
  "SC-JPN-VOC-GAP19-000014": 1,
  "SC-JPN-VOC-GAP19-000016": 1,
  "SC-JPN-VOC-GAP19-000017": 2,
  "SC-JPN-VOC-GAP19-000018": 2,
  "SC-JPN-VOC-GAP19-000020": 1,
  "SC-JPN-VOCB-20261205-001": 2,
  "SC-JPN-VOCB-20261205-002": 3,
  "SC-JPN-VOCB-20261205-003": 2,
  "SC-JPN-VOCB-20261205-004": 1,
  "SC-JPN-VOCB-20261205-005": 2,
  "SC-JPN-VOCB-20261205-006": 2,
  "SC-JPN-VOCB-20261205-007": 2,
  "SC-JPN-VOCB-20261205-008": 2,
  "SC-JPN-VOCB-20261205-009": 3,
  "SC-JPN-VOCB-20261205-010": 2,
  "SC-JPN-VOCB-20261205-011": 3,
  "SC-JPN-VOCB-20261205-012": 3,
  "SC-JPN-VOCB-20261205-013": 2,
  "SC-JPN-VOCB-20261205-014": 3,
  "SC-JPN-VOCB-20261205-015": 2,
  "SC-JPN-VOCB-20261205-016": 2,
  "SC-JPN-VOCB-20261205-017": 2,
  "SC-JPN-VOCB-20261205-018": 3,
  "SC-JPN-YOJ-000001": 1,
  "SC-JPN-YOJ-000002": 3,
  "SC-JPN-YOJ-000003": 1,
  "SC-JPN-YOJ-000004": 1,
  "SC-JPN-YOJ-000005": 2,
  "SC-JPN-YOJ-000006": 3,
  "SC-JPN-YOJ-000007": 3,
  "SC-JPN-YOJ-000008": 2,
  "SC-JPN-YOJ-000009": 3,
  "SC-JPN-YOJ-000010": 2,
  "SC-JPN-YOJ-000011": 1,
  "SC-JPN-YOJ-000012": 2,
  "SC-JPN-YOJ-000013": 1,
  "SC-JPN-YOJ-000014": 2,
  "SC-JPN-YOJ-000015": 2,
  "SC-JPN-YOJ-000016": 2,
  "SC-JPN-YOJ-000017": 1,
  "SC-JPN-YOJ-000018": 1,
  "SC-JPN-YOJ-000019": 1,
  "SC-JPN-YOJ-000020": 1,
  "SC-JPN-YOJ-000021": 2,
  "SC-JPN-YOJ-000022": 2,
  "SC-JPN-YOJ-000023": 3,
  "SC-JPN-YOJ-000024": 3,
  "SC-JPN-YOJ-000025": 2,
  "SC-JPN-YOJ-000026": 1,
  "SC-JPN-YOJ-000027": 2,
  "SC-JPN-YOJ-000028": 2,
  "SC-JPN-YOJ-000029": 1,
  "SC-JPN-YOJ-000030": 3,
  "SC-JPN-YOJ-000031": 2,
  "SC-JPN-YOJ-000032": 3,
  "SC-JPN-YOJ-000033": 2,
  "SC-JPN-YOJ-000034": 2,
  "SC-JPN-YOJ-000035": 1,
  "SC-JPN-YOJ-000036": 2,
  "SC-JPN-YOJ-000037": 2,
  "SC-JPN-YOJ-000038": 2,
  "SC-JPN-YOJ-000039": 3,
  "SC-JPN-YOJ-000040": 1,
  "SC-JPN-YOJ-000041": 2,
  "SC-JPN-YOJ-000042": 2,
  "SC-JPN-YOJ-000043": 1,
  "SC-JPN-YOJ-000044": 1,
  "SC-JPN-YOJ-000045": 1,
  "SC-JPN-YOJ-000046": 2,
  "SC-JPN-YOJ-000047": 2,
  "SC-JPN-YOJ-000048": 2,
  "SC-JPN-YOJ-000049": 2,
  "SC-JPN-YOJ-000050": 2,
  "SC-JPN-YOJ-20261206-F01": 1,
  "SC-JPN-YOJ-20261206-F02": 1,
  "SC-JPN-YOJ-20261206-F03": 2,
  "SC-JPN-YOJ-20261206-F04": 3,
  "SHR-JPN-FIN-20261209-001": 1,
  "SHR-JPN-FIN-20261209-002": 1,
  "SHR-JPN-FIN-20261209-003": 2,
  "SHR-JPN-FIN-20261209-004": 2,
  "SHR-JPN-FIN-20261209-005": 1,
  "SHR-JPN-FIN-20261209-006": 2,
  "SHR-JPN-FIN-20261209-007": 1,
  "SHR-JPN-FIN-20261209-008": 1,
  "SHR-KAN-20261123-003": 1,
  "SHR-KAN-20261123-005": 1,
  "SHR-KAN-20261123-006": 1,
  "SHR-WEB-20261124-004": 2,
  "SHR-WEB-20261124-005": 2,
  "SHR-WEB-20261124-006": 2,
  "SHR-WEB-20261124-007": 1,
  "SHR-WEB-20261124-008": 1
});
function questionPriority(q){return [1,2,3].includes(q.priority)?q.priority:(q.subject==="国語"&&Object.hasOwn(JPN_PUBLIC_PRIORITY,q.id))?JPN_PUBLIC_PRIORITY[q.id]:Object.hasOwn(ADDED_PUBLIC_PRIORITY,q.id)?ADDED_PUBLIC_PRIORITY[q.id]:Object.hasOwn(PUBLIC_PRIORITY,q.id)?PUBLIC_PRIORITY[q.id]:(q.subject==="社会"&&Object.hasOwn(REVIEWED_GEO_GAP14_METADATA,q.id)?REVIEWED_GEO_GAP14_METADATA[q.id].priority:null);}
// Japanese display-only classification. Raw approved CSV and learning records remain unchanged.
const JPN_DISPLAY_ALIASES = Object.freeze({"ことわざ / 意味・用法":["語彙","ことわざ"],"四字熟語 / 語彙・用法":["語彙","四字熟語"],"慣用句 / 意味・用法":["語彙","慣用句"],"漢字 / 読み":["漢字","漢字の読み"],"漢字 / 漢字の書き":["漢字","書き取り・文脈"],"語彙 / 同音異義語":["漢字","同音異義語"],"文法 / 接続詞":["文法","接続語"],"文法 / 接続詞・接続関係":["文法","接続語"],"文法 / 敬語":["文法","敬語・語法"],"敬語 / 尊敬語":["文法","敬語・語法"],"敬語 / 尊敬語・謙譲語":["文法","敬語・語法"],"敬語 / 意味・用法":["文法","敬語・語法"],"敬語 / 用法":["文法","敬語・語法"],"敬語 / 謙譲語":["文法","敬語・語法"],"古文 / 主語の把握":["古典","古文読解"],"文法 / 主述":["文法","文節・文の成分"],"文法 / 助詞":["文法","品詞"],"文法 / 文の成分":["文法","文節・文の成分"],"文法 / 文節":["文法","文節・文の成分"],"文法 / 連体修飾":["文法","文節・文の成分"],"読解 / 主張と根拠":["読解","説明文・論説文"],"読解 / 論理構成":["読解","説明文・論説文"],"表現 / 意見文":["表現","理由・根拠記述"]});
const JPN_DISPLAY_IDS = Object.freeze({"SC-JPN-CLS-000025":["古典","古語・歴史的仮名遣い"],"SC-JPN-CLS-000026":["古典","古語・歴史的仮名遣い"],"SC-JPN-CLS-000030":["古典","古語・歴史的仮名遣い"],"SC-JPN-CLS-000027":["古典","古文文法"],"SC-JPN-CLS-000028":["古典","漢文"],"SC-JPN-CLS-000029":["古典","漢文"],"SC-JPN-CLS-000040":["古典","漢文"],"SC-JPN-CLS-000039":["古典","古文"],"SC-JPN-GAP-STD-000016":["古典","古文"],"SC-JPN-GRA-000062":["文法","文節・文の成分"],"SC-JPN-GRA-000071":["文法","文節・文の成分"],"SC-JPN-GRA-000072":["文法","文節・文の成分"],"SC-JPN-GRA-000074":["文法","文節・文の成分"],"SC-JPN-GRA-000070":["文法","接続語"],"SC-JPN-GRA-GAP19-000001":["文法","文節・文の成分"],"SC-JPN-GRA-GAP19-000002":["文法","文節・文の成分"],"SC-JPN-GRA-GAP19-000003":["文法","文節・文の成分"],"SC-JPN-GRA-GAP19-000004":["文法","文節・文の成分"],"SC-JPN-GRA-GAP19-000005":["文法","文節・文の成分"],"SC-JPN-GRA-GAP19-000006":["文法","接続語"],"SC-JPN-GRA-GAP19-000010":["文法","接続語"],"SC-JPN-GRA-GAP19-000011":["文法","接続語"],"SC-JPN-GAP24-000001":["文法","文節・文の成分"],"SC-JPN-GAP24-000002":["文法","文節・文の成分"],"SC-JPN-GAP24-000003":["文法","文節・文の成分"],"SC-JPN-GAP24-000004":["文法","文節・文の成分"],"SC-JPN-GAP24-000005":["文法","文節・文の成分"],"SC-JPN-GAP46-000091":["文法","文節・文の成分"],"SC-JPN-GAP46-000092":["文法","文節・文の成分"],"SC-JPN-GAP46-000093":["文法","文節・文の成分"],"SC-JPN-GAP46-000095":["文法","文節・文の成分"],"SC-JPN-GAP46-000108":["文法","文節・文の成分"],"SC-JPN-GAP46-000109":["文法","文節・文の成分"],"SC-JPN-GAP46-000110":["文法","文節・文の成分"],"SC-JPN-GAP46-000094":["文法","接続語"]});
function japaneseDisplayV1(q){
  if(q.subject!=="国語")return {};
  const key=q.field_name+" / "+q.topic_name;
  const pair=Object.hasOwn(JPN_DISPLAY_IDS,q.id)?JPN_DISPLAY_IDS[q.id]:Object.hasOwn(JPN_DISPLAY_ALIASES,key)?JPN_DISPLAY_ALIASES[key]:[q.field_name,q.topic_name];
  return {display_major:pair[0],display_minor:pair[1]};
}
// Reviewed display-only ID mappings; raw classification and learning identity are immutable.
const JPN_V2_IDS = Object.freeze({"SC-JPN-GAP22-000001":["漢字","熟語の読み"],"SC-JPN-GAP22-000002":["漢字","熟語の読み"],"SC-JPN-GAP22-000003":["漢字","熟語の読み"],"SC-JPN-GAP22-000004":["漢字","熟語の読み"],"SC-JPN-GAP22-000005":["漢字","熟語の読み"],"SC-JPN-GAP22-000006":["漢字","熟語の読み"],"SC-JPN-GAP22-000007":["漢字","熟語の読み"],"SC-JPN-GAP22-000008":["漢字","熟語の読み"],"SC-JPN-GAP22-000009":["漢字","熟語の読み"],"SC-JPN-GAP22-000010":["漢字","熟語の読み"],"SC-JPN-GAP22-000011":["漢字","熟語の読み"],"SC-JPN-GAP22-000012":["漢字","熟語の読み"],"SC-JPN-GAP22-000013":["漢字","熟語の読み"],"SC-JPN-GAP22-000014":["漢字","熟語の読み"],"SC-JPN-GAP22-000015":["漢字","熟語の読み"],"SC-JPN-GAP22-000017":["漢字","熟語の読み"],"SC-JPN-GAP22-000018":["漢字","熟語の読み"],"SC-JPN-GAP22-000019":["漢字","熟語の読み"],"SC-JPN-GAP22-000020":["漢字","熟語の読み"],"SC-JPN-KAN-000001":["漢字","熟語の読み"],"SC-JPN-KAN-000011":["漢字","熟語の読み"],"SC-JPN-KAN-000012":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000001":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000002":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000006":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000008":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000009":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000010":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000012":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000013":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000014":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000015":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000016":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000017":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000019":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000020":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000021":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000022":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000024":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000025":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000026":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000027":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000028":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000029":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000030":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000031":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000032":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000033":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000034":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000035":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000036":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000037":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000038":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000039":["漢字","熟語の読み"],"SC-JPN-KAN-GAP20-000040":["漢字","熟語の読み"],"SHR-KAN-20261123-003":["漢字","熟語の読み"],"SHR-KAN-20261123-005":["漢字","熟語の読み"],"SHR-KAN-20261123-006":["漢字","熟語の読み"],"SC-JPN-GAP47-000002":["漢字","文脈で読む漢字"],"SC-JPN-GAP47-000003":["漢字","文脈で読む漢字"],"SC-JPN-GAP47-000006":["漢字","文脈で読む漢字"],"SC-JPN-GAP47-000007":["漢字","文脈で読む漢字"],"SC-JPN-GAP47-000008":["漢字","文脈で読む漢字"],"SC-JPN-GAP47-000010":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000001":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000002":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000005":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000009":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000010":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000011":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000012":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000013":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000015":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000017":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000018":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000021":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000022":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000023":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000024":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000029":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000030":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000034":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000035":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000036":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000038":["漢字","文脈で読む漢字"],"SC-JPN-GAP48-000039":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-001":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-002":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-003":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-004":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-005":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-006":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-007":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-008":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-009":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-010":["漢字","文脈で読む漢字"],"SC-JPN-READ-20261205-011":["漢字","文脈で読む漢字"],"SC-JPN-GAP27-000002":["語彙","故事成語"],"SC-JPN-GAP11-000005":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000009":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000010":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000011":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000012":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000014":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000016":["語彙","四字熟語・意味"],"SC-JPN-GAP11-000017":["語彙","四字熟語・意味"],"SC-JPN-GAP46-000015":["語彙","四字熟語・意味"],"SC-JPN-GAP46-000036":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000091":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000093":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000095":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000096":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000097":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000098":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000099":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000100":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000101":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000102":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000103":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000106":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000108":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000109":["語彙","四字熟語・意味"],"SC-JPN-GAP48-000110":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000001":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000002":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000003":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000004":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000005":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000006":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000007":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000008":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000009":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000010":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000011":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000012":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000013":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000014":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000015":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000016":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000017":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000018":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000019":["語彙","四字熟語・意味"],"SC-JPN-YOJ-000020":["語彙","四字熟語・意味"],"SC-JPN-GAP46-000001":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000002":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000003":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000004":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000005":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000006":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000007":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000008":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000009":["語彙","四字熟語・実践"],"SC-JPN-GAP46-000011":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000021":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000022":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000023":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000024":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000025":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000026":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000027":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000028":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000029":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000030":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000031":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000032":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000033":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000034":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000035":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000036":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000037":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000038":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000039":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000040":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000041":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000042":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000043":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000044":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000045":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000046":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000047":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000048":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000049":["語彙","四字熟語・実践"],"SC-JPN-YOJ-000050":["語彙","四字熟語・実践"],"SC-JPN-YOJ-20261206-F01":["語彙","四字熟語・実践"],"SC-JPN-YOJ-20261206-F02":["語彙","四字熟語・意味"],"SC-JPN-YOJ-20261206-F03":["語彙","四字熟語・実践"],"SC-JPN-YOJ-20261206-F04":["語彙","四字熟語・意味"]});
function japaneseDisplay(q,version=2){
  const old=japaneseDisplayV1(q);
  if(q.subject!=="国語"||version===1)return old;
  const pair=Object.hasOwn(JPN_V2_IDS,q.id)?JPN_V2_IDS[q.id]:[old.display_major,old.display_minor];
  return {display_major:pair[0],display_minor:pair[1],legacy_display_major:old.display_major,legacy_display_minor:old.display_minor};
}
function socialDisplay(q){
  if(q.subject!=="社会")return {};
  const key=q.field_name+" / "+q.topic_name;
  const item=Object.hasOwn(SOCIAL_DISPLAY_CORRECTIONS,q.id)?SOCIAL_DISPLAY_CORRECTIONS[q.id]:(Object.hasOwn(SOCIAL_DISPLAY,q.id)?SOCIAL_DISPLAY[q.id]:(Object.hasOwn(REVIEWED_GEO_GAP14_METADATA,q.id)?REVIEWED_GEO_GAP14_METADATA[q.id].display:(Object.hasOwn(SOCIAL_EXACT_UNIT,key)?SOCIAL_EXACT_UNIT[key]:null)));
  return {display_chapter:item?.[0]||"その他（分類確認中）",display_section:item?.[1]||""};
}
function publishedExplanation(q){
  if(q.subject!=="社会"||!Object.hasOwn(PUBLISHED_EXPLANATIONS,q.id))return {};
  try{const u=new URL(PUBLISHED_EXPLANATIONS[q.id]);if(u.protocol==="https:"&&["www.youtube.com","youtube.com","youtu.be"].includes(u.hostname))return {video_url:u.href}}catch(_){}
  return {};
}
// Opt-in preview only. Never interpret display labels as raw source-unit keys.
// Fixed practice sets contain approved public question IDs only; the current feed is revalidated on each request.
const JPN_READING_SETS = Object.freeze({"JPN-READ-SET-1":["SC-JPN-GAP22-000002","SC-JPN-GAP22-000014","SC-JPN-KAN-000011","SC-JPN-KAN-GAP20-000001","SC-JPN-KAN-GAP20-000020","SC-JPN-KAN-GAP20-000025","SC-JPN-KAN-GAP20-000029","SC-JPN-KAN-GAP20-000038","SHR-KAN-20261123-005","SC-JPN-GAP22-000001","SC-JPN-GAP22-000004","SC-JPN-GAP22-000006","SC-JPN-GAP22-000009","SC-JPN-GAP22-000012","SC-JPN-GAP22-000017","SC-JPN-GAP22-000019","SC-JPN-KAN-GAP20-000008","SC-JPN-KAN-GAP20-000012","SC-JPN-KAN-GAP20-000014","SC-JPN-KAN-GAP20-000021","SC-JPN-KAN-GAP20-000028","SC-JPN-KAN-GAP20-000031","SC-JPN-KAN-GAP20-000034","SC-JPN-KAN-GAP20-000037","SC-JPN-R2-20261206-001","SC-JPN-GAP22-000011","SC-JPN-GAP22-000020","SC-JPN-KAN-GAP20-000010","SC-JPN-KAN-GAP20-000017","SC-JPN-KAN-GAP20-000032"],"JPN-READ-SET-2":["SC-JPN-GAP22-000007","SC-JPN-KAN-000001","SC-JPN-KAN-000012","SC-JPN-KAN-GAP20-000015","SC-JPN-KAN-GAP20-000024","SC-JPN-KAN-GAP20-000026","SC-JPN-KAN-GAP20-000035","SHR-KAN-20261123-003","SHR-KAN-20261123-006","SC-JPN-GAP22-000003","SC-JPN-GAP22-000005","SC-JPN-GAP22-000008","SC-JPN-GAP22-000010","SC-JPN-GAP22-000015","SC-JPN-GAP22-000018","SC-JPN-KAN-GAP20-000006","SC-JPN-KAN-GAP20-000009","SC-JPN-KAN-GAP20-000013","SC-JPN-KAN-GAP20-000019","SC-JPN-KAN-GAP20-000027","SC-JPN-KAN-GAP20-000030","SC-JPN-KAN-GAP20-000033","SC-JPN-KAN-GAP20-000036","SC-JPN-KAN-GAP20-000039","SC-JPN-R2-20261206-002","SC-JPN-GAP22-000013","SC-JPN-KAN-GAP20-000002","SC-JPN-KAN-GAP20-000016","SC-JPN-KAN-GAP20-000022","SC-JPN-KAN-GAP20-000040"]});
function japaneseReadingSet(params,approved){
  if(!params.has("practice_set"))return null;
  const one=k=>params.getAll(k).length===1?params.get(k):null;
  const id=one("practice_set");
  if(!Object.hasOwn(JPN_READING_SETS,id)||one("subject")!=="国語"||one("classification")!=="jp-v2"||one("from")!=="configure"||one("mode")!=="normal"||one("count")!=="all"||one("range")!==JSON.stringify(["漢字","熟語の読み"])||params.has("scope_preview"))throw Error("Invalid practice set");
  const ids=JPN_READING_SETS[id],byId=new Map(approved.map(q=>[q.id,q]));
  const rows=ids.map(id=>byId.get(id));
  if(rows.some(q=>!q||q.subject!=="国語"||japaneseDisplay(q).display_major!=="漢字"||japaneseDisplay(q).display_minor!=="熟語の読み"))return [];
  return rows;
}
function previewStudyScope(params){
  if(!params.has("scope_preview"))return null;
  const one=k=>params.getAll(k).length===1?params.get(k):null;
  const valid=v=>typeof v==="string"&&v.length>0&&v.length<=128&&v===v.trim()&&v!=="all";
  const kind=one("scope_preview"),subject=one("subject");
  if(!["subject","unit"].includes(kind)||!["国語","数学","英語","理科","社会"].includes(subject))throw Error("Invalid preview scope");
  if(kind==="subject")return {kind,subject};
  const grade=one("grade"),major=one("major"),minor=one("unit");
  if(![grade,major,minor].every(valid)||["range","chapter","section","classification"].some(k=>params.has(k)))throw Error("Invalid raw unit preview scope");
  return {kind,subject,grade,major,minor};
}
function filterPreviewStudy(approved,scope){
  if(!scope)return approved;
  return approved.filter(q=>q.subject===scope.subject&&(scope.kind==="subject"||
    (q.grade===scope.grade&&q.field_name===scope.major&&q.topic_name===scope.minor)));
}
// Approved-only learning interface: no embedded legacy question bank is served publicly.
function approvedOnlyHtml(questions) {
  const json = JSON.stringify(questions.map(q=>({...q,...socialDisplay(q),...japaneseDisplay(q),...publishedExplanation(q),...answerImage(q),priority:questionPriority(q)}))).replace(/</g,"\\u003c").replace(/>/g,"\\u003e").replace(/&/g,"\\u0026");
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SHIRUNOERA｜一問一答</title><meta name="robots" content="noindex,follow"><style>
:root{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans JP",sans-serif;color:#29232a;background:#faf8f4;--wine:#632b40;--ink:#29232a;--muted:#69636a;--line:#e0d6d0;--paper:#fffdfb;--blue:#294454;--accent:#bd9d88}
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#faf8f4;color:var(--ink);line-height:1.65}a{color:var(--wine);text-decoration:none}
button{font:inherit;cursor:pointer}button:focus-visible,a:focus-visible{outline:3px solid #b78563;outline-offset:3px}
.site-header{background:#fffdfb;border-bottom:1px solid var(--line)}.header-inner{max-width:960px;margin:auto;padding:13px 20px;display:flex;justify-content:space-between;align-items:center;gap:20px}.brand{font-family:Georgia,"Times New Roman",serif;letter-spacing:.18em;font-size:23px;font-weight:600;color:var(--wine)}.home-link{font-size:13px;white-space:nowrap}
.hero-strip{background:linear-gradient(116deg,#331923,#662b40 62%,#314959);color:#fff6ef;min-height:120px;padding:22px 20px;position:relative;overflow:hidden;text-align:center}.hero-strip:before{content:"";position:absolute;right:-50px;top:-120px;width:350px;height:350px;border:1px solid #d9b9a653;border-radius:50%;box-shadow:0 0 0 38px #d9b9a612,0 0 0 90px #d9b9a60d}.hero-strip small{display:block;font:10px Georgia,serif;letter-spacing:.22em;color:#e9d1c8}.hero-strip h1{position:relative;font:italic 38px/1 Georgia,serif;margin:14px 0 0;letter-spacing:.025em;font-weight:400}
main{max-width:960px;margin:auto;padding:20px 20px 64px}.tag{font-size:11px;color:var(--wine);letter-spacing:.08em}.breadcrumb{color:var(--muted);font-size:13px;margin-bottom:13px}
.card{background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:25px;margin:20px 0;box-shadow:0 8px 30px rgba(58,33,39,.035)}h2{font-size:clamp(21px,3vw,29px);line-height:1.65}h3{margin:12px 0;font-size:18px}.muted{color:var(--muted)}
#selector button{background:#fff;border:1px solid var(--line);color:var(--wine);border-radius:7px;display:inline-block;margin:6px 7px 6px 0;padding:12px 19px;font-weight:600}
#selector button:hover{border-color:var(--wine);background:#fcf3f1}
#quiz{padding:0;overflow:hidden}.quiz-head{background:var(--wine);color:#fff7f3;display:flex;gap:15px;align-items:center;justify-content:space-between;padding:14px 22px}.quiz-head strong{font-size:20px;letter-spacing:.10em}.quiz-head small{font:11px Georgia,serif;letter-spacing:.14em;color:#eecdc6}
.quiz-inner{padding:22px 27px 27px}.quiz-nav{display:flex;justify-content:space-between;align-items:center;gap:14px}.quiz-nav button{font-size:12px;color:var(--wine);background:transparent;border:1px solid var(--line);padding:9px 13px;border-radius:7px}
#progress{font-size:13px;letter-spacing:.04em;text-align:right}.quiz-question-label{font:12px Georgia,serif;letter-spacing:.14em;color:var(--wine);margin-top:23px}
#question{font-weight:650;font-size:clamp(20px,2.8vw,26px);line-height:1.8;border-left:3px solid var(--wine);padding-left:18px;margin:12px 0 25px}
#choices{display:grid;grid-template-columns:1fr 1fr;gap:12px}#choices button{display:flex;align-items:center;gap:12px;text-align:left;background:#fffdfa;color:var(--ink);border:1px solid #cfbeb5;border-radius:8px;min-height:75px;padding:15px 18px;font-size:17px;margin:0;transition:background .15s,border-color .15s}#choices button:hover:not(:disabled){border-color:var(--wine);background:#fcf3f1}
#choices button:disabled{cursor:default;opacity:1}#choices button.ok{border:2px solid #53775d;background:#f0f6ee;color:#203c2b}#choices button.bad{border:2px solid #a95566;background:#fff0f1;color:#7a293b}
#answer{font-size:16px;line-height:1.8;white-space:pre-wrap;margin-top:22px;border:1px solid #d6c0b9;background:#fbf4f0;border-radius:9px;padding:20px}
#answer:empty{display:none}#answer strong{color:var(--wine)}
#next{display:block;width:100%;max-width:360px;margin:25px auto 4px;text-align:center;background:var(--wine);border:0;color:#fff;border-radius:7px;padding:16px 22px;font-weight:700;font-size:17px}
.results-card{border:1px solid var(--line);background:var(--paper);border-radius:10px;padding:28px;margin:20px 0;text-align:center}
.results-card h2{font-size:27px;margin:5px 0}.results-eyebrow{font:12px Georgia,serif;color:var(--wine);letter-spacing:.15em}.result-score{font:italic 48px Georgia,serif;color:var(--wine);margin:18px 0 8px}.results-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:24px}
.results-actions button,.results-actions a{min-height:45px;border-radius:7px;padding:11px 17px;font-size:15px;font-weight:700;text-decoration:none;background:#fff;border:1px solid var(--wine);color:var(--wine)}.results-actions .primary{background:var(--wine);color:#fff}
.results-card .summary-note{color:var(--muted);font-size:13px}
.video-card{margin-top:18px;border:1px solid var(--line);border-radius:9px;padding:19px 23px;background:#fffdfb}.video-card h3{font-size:17px;margin:0 0 5px;color:var(--wine)}.video-card p{font-size:12px;margin:0;color:var(--muted)}.video-placeholder{display:flex;gap:12px;align-items:center;margin-top:12px;border-radius:6px;background:#f1efed;padding:12px;color:#646b75;font-size:13px}.video-placeholder span:first-child{font-size:24px}
footer{padding:22px;text-align:center;color:#81737a;font-size:12px}[hidden]{display:none!important}
@media(max-width:620px){.header-inner{padding:11px 14px}.brand{font-size:18px;letter-spacing:.10em}.hero-strip{min-height:100px;padding:20px 12px}.hero-strip h1{font-size:29px}main{padding:12px 12px 48px}.card{padding:17px;margin:13px 0}.quiz-head{padding:11px 14px}.quiz-head strong{font-size:17px}.quiz-inner{padding:17px 15px 20px}#choices{grid-template-columns:1fr;gap:9px}#choices button{min-height:57px;padding:12px 13px;font-size:16px}#question{font-size:20px;margin-bottom:17px;padding-left:13px}.video-card{padding:16px}}

/* Editorial quiz palette — keep questions and answer feedback legible. */
:root{--wine:#622b45;--ink:#352b2f;--muted:#66525a;--line:#cfb9ae;--paper:#fbf3e8;--accent:#b59162;--serif:"Yu Mincho","Hiragino Mincho ProN","Noto Serif JP",Georgia,serif}
body{background:radial-gradient(ellipse at 94% 6%,#dce5d6 0,transparent 35%),linear-gradient(125deg,#ead3d4,#f2e5d5 50%,#e3d4c3)}
.site-header{background:linear-gradient(105deg,#e3bcc6,#edd3ca 52%,#e9d4b4);border-top:4px solid var(--wine);border-bottom-color:var(--line)}
.header-inner{min-height:64px}.brand{color:#472335;font-weight:500}.home-link{color:#622b45;font-weight:600}
.hero-strip{background:linear-gradient(120deg,#e9cbd0,#eddcbf 75%,#d9e2d2);color:#472335;min-height:0;padding:23px 20px 25px;border-bottom:1px solid var(--line)}
.hero-strip::before{display:none}.hero-strip small{color:#66525a}.hero-strip h1{font:600 clamp(24px,3.5vw,35px)/1.4 var(--serif);letter-spacing:.06em;margin:5px 0 0}
.tag{font-size:11px;color:#66525a}
.card,.results-card,.video-card{background:linear-gradient(145deg,#fbf3e8,#f2e4d5);border-color:var(--line);border-radius:4px;box-shadow:0 7px 24px #68423313}
#selector h2,.results-card h2{font-family:var(--serif);color:#472335}
#selector button{background:linear-gradient(145deg,#f9ebdd,#e9d4da);border-color:#c6aea8;border-radius:4px;color:var(--wine);min-height:46px}
#selector button:hover{background:#e8cbd4}#selector button[aria-pressed="true"]{background:var(--wine);color:#fff}#selector button:disabled{opacity:.5;cursor:default}.social-range{margin-top:12px}.social-range label{display:flex;align-items:center;gap:10px;padding:11px 8px;border-bottom:1px solid var(--line);cursor:pointer}.social-range input{width:19px;height:19px;accent-color:var(--wine)}.social-chapter details{margin:0 0 12px 26px}.social-chapter summary{cursor:pointer;padding:9px 0;color:var(--wine)}.social-chapter details label{font-size:14px;font-weight:normal}
.quiz-head{background:linear-gradient(105deg,#622b45,#88465f);color:#fff6eb}.quiz-head small{color:#f4e2d4}
.quiz-nav button{border-color:#c6aea8;background:#f8e9de;color:var(--wine);min-height:44px}
#progress{color:var(--muted);font-variant-numeric:tabular-nums}
.quiz-question-label{font:600 12px/1.5 system-ui,sans-serif;letter-spacing:.08em}
#question{border-left-color:#a77a88;color:var(--ink);overflow-wrap:anywhere}
#choices button{background:#fff7ed;border-color:#c6aea8;border-radius:5px;color:var(--ink);overflow-wrap:anywhere}
#choices button:hover:not(:disabled){background:#f3e0e3;border-color:var(--wine)}
#choices button.ok{background:#e1eddf;border-color:#52775f;color:#203c2b}
#choices button.bad{background:#f6dce1;border-color:#a95566;color:#7a293b}
#answer{background:linear-gradient(145deg,#f4e4dc,#f6ead9);border-color:#c6aea8;border-radius:5px;overflow-wrap:anywhere}
#next,.results-actions .primary{background:linear-gradient(110deg,#622b45,#88465f);color:#fff6eb;border-radius:4px}
.results-actions button{background:#faebdf;border-color:var(--wine);border-radius:4px}#return-guide[hidden]{display:none}
.result-score{font:500 clamp(36px,5vw,48px)/1.25 Georgia,serif;color:var(--wine);font-variant-numeric:tabular-nums}
.result-score.jpn-total{font-family:inherit;font-size:clamp(23px,4vw,32px);font-weight:600;font-style:normal;line-height:1.4;overflow-wrap:anywhere}
#result-accuracy{font-size:14px}
.results-eyebrow{font:600 12px/1.5 system-ui,sans-serif}
.video-card h3{color:var(--wine)}.video-placeholder{background:#e3e6d9;color:#42584b}
footer{color:#573849}
@media(max-width:620px){.header-inner{min-height:55px;gap:10px}.home-link{font-size:12px}.hero-strip{padding:13px 12px 15px}.hero-strip h1{font-size:23px}.hero-strip small{font-size:10px}.quiz-nav{align-items:flex-start;gap:8px}.quiz-nav button{font-size:11px;padding:8px 9px}.quiz-inner{padding:15px 14px 20px}#question{font-size:20px}#choices button{min-height:57px}#progress{font-size:12px}}
@media(prefers-reduced-motion:reduce){#choices button{transition:none}}
.answer-figure{margin:14px 0 0}.answer-figure img{display:block;width:100%;max-width:640px;height:auto;margin:auto;border:1px solid var(--line);border-radius:6px}.answer-figure figcaption{font-size:12px;margin-top:5px;color:var(--wine)}#question-priority{display:inline-block;margin-left:6px;color:var(--wine);font-size:12px;letter-spacing:0}.priority-label{font-weight:650}#skip-question{display:block;width:100%;min-height:44px;margin:12px 0 0;padding:9px 12px;color:var(--wine);background:#fffdf9;border:1px solid #806973;border-radius:5px;font-size:14px}#skip-question[hidden],#review-skipped[hidden]{display:none}.question-tools{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:18px}.question-tools .quiz-question-label{margin-top:0}#mark-question{min-height:44px;padding:7px 10px;border:1px solid var(--line);border-radius:6px;background:#fff8ed;color:var(--wine);font-size:13px}#mark-question[aria-pressed=true]{background:#ecd4dc;border-color:var(--wine);font-weight:700}#mark-status{font-size:12px;color:var(--wine);margin:0}#mode-empty{border:1px solid var(--line);padding:12px;border-radius:6px}

/* Reading and answer controls remain legible in every state. */
body{--muted:#52434c;--ink:#30232b;--wine:#622b45;color-scheme:light}
#quiz,.results-card,.video-card,#selector{background:#fffdf9}
#question{color:#30232b;border-left-color:#622b45}
#choices button{background:#fffdf9;color:#30232b;border-color:#806973}
#choices button:hover:not(:disabled){background:#f4e7ec;border-color:#622b45}
#choices button.ok{background:#e2f0e5;color:#173e27;border-color:#356344}
#choices button.bad{background:#f9e4e8;color:#78233b;border-color:#96374e}
#mark-question,.quiz-nav button,#selector button{background:#fffdf9;color:#4b2639;border-color:#806973}
#mark-question[aria-pressed=true]{background:#622b45;color:#fff;border-color:#622b45}
#mark-question:disabled{background:#eee8e4;color:#61545a;opacity:1}
#answer{background:#f8eee6;color:#30232b;border-color:#806973}
#next,.results-actions .primary,.quiz-head{background:#622b45;color:#fff}
.quiz-head small{color:#fff}
button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid #164b70;outline-offset:2px}
</style></head><body><header class="site-header"><div class="header-inner"><div class="brand">SHIRUNOERA</div><a href="/high-school" class="home-link">高校受験へ戻る ↗</a></div></header><div class="hero-strip"><small>高校受験</small><h1>一問一答で、知識を確かに。</h1></div>
  <main><div class="tag">監査済み・公開承認済みの問題のみ表示</div>
  <section id="selector" class="card"><h2>教科を選ぶ</h2><p id="mode-empty" class="muted" role="status" hidden></p><div id="subjects"></div><div id="units" hidden><h3 id="unit-title">単元を選ぶ</h3><div id="unit-buttons"></div></div><p id="empty" class="muted" hidden>現在、公開できる問題はありません。監査完了後に追加されます。</p></section>
  <section id="quiz" class="card" hidden><div class="quiz-head"><strong>一問一答</strong><small>学習モード</small></div><div class="quiz-inner"><div class="quiz-nav"><button id="back" type="button">← 教科・単元を選び直す</button><p id="progress" class="muted"></p></div><p id="basic-block-note" class="muted" role="status" hidden></p><div class="question-tools"><div class="quiz-question-label">問題 <span id="question-priority" class="priority-label"></span></div><button id="mark-question" type="button" aria-pressed="false">☆ チェック</button></div><p id="mark-status" role="status"></p><h2 id="question"></h2><div id="choices"></div><button id="skip-question" type="button">わからない・スキップ</button><div id="answer" role="status" aria-live="polite"></div><button id="next" hidden>次の問題へ</button></div></section><section id="results" class="results-card" hidden aria-live="polite"><div class="results-eyebrow">学習の振り返り</div><h2>今回の学習結果</h2><div id="result-score" class="result-score"></div><p id="result-detail"></p><p id="result-accuracy" class="muted" hidden></p><p id="result-mistakes" class="summary-note"></p><div class="results-actions"><button type="button" id="review-wrong">間違えた問題を復習</button><button type="button" id="review-skipped" hidden>飛ばした問題を復習</button><button type="button" id="retry-all">同じ問題をもう一度</button><a id="return-guide" hidden>この単元の解説に戻る</a><a class="primary" href="/high-school">学習記録へ戻る ↗</a></div></section><section id="unit-video" class="video-card" hidden><h3>単元別 解説動画</h3><p id="video-unit"></p><a id="video-link" rel="noopener noreferrer" target="_blank">解説動画を見る ↗</a></section>
  </main><footer>© SHIRUNOERA</footer>
  <script>const questions=${json};const socialOrder=${JSON.stringify(SOCIAL_CHAPTER_ORDER)};let selected=[],current=0,score=0,sessionAnswers=[],sessionBase=[],sessionSkipped=[],sessionPreserveOrder=false,sessionBasicBlocks=false;
  const el=id=>document.getElementById(id);

function readModeData(key,field){
  try{const raw=localStorage.getItem(key);if(raw===null)return Object.create(null);
    const data=JSON.parse(raw);return data?.schema===1&&data[field]&&typeof data[field]==="object"&&!Array.isArray(data[field])?data[field]:null;
  }catch(e){return null}
}
function modeData(mode){
  if(mode==="marked")return readModeData("shirunoera.bookmarks.v1","items");
  if(mode==="wrong"||mode==="unseen")return readModeData("shirunoera.learning.v1","answers");
  return Object.create(null)
}
function modeMatch(q,mode,data){
  if(mode==="normal")return true;
  if(data===null)return false;
  const past=Object.hasOwn(data,q.id)?data[q.id]:null;
  if(mode==="wrong")return past?.correct===false;
  if(mode==="unseen")return typeof past?.correct!=="boolean";
  if(mode==="marked")return past===true;
  return false
}

  function renderBookmark(q){
    const btn=el("mark-question"),items=modeData("marked");
    const marked=items!==null&&Object.hasOwn(items,q.id)&&items[q.id]===true;
    btn.disabled=items===null;btn.setAttribute("aria-pressed",String(marked));
    btn.textContent=marked?"✓ チェック済み":"☆ チェック";
    btn.title=items===null?"この端末のチェック記録を読み取れません":"復習したい問題を保存・解除";
  }
  el("mark-question").onclick=()=>{
    const q=selected[current],items=modeData("marked");if(!q||items===null)return;
    const next=Object.assign(Object.create(null),items);
    if(next[q.id]===true)delete next[q.id];else next[q.id]=true;
    try{localStorage.setItem("shirunoera.bookmarks.v1",JSON.stringify({schema:1,items:next}));renderBookmark(q);el("mark-status").textContent=""}
    catch(e){el("mark-status").textContent="チェックを保存できませんでした。"}
  };
  function saveLearningAnswer(q,correct){
    try{
      const key="shirunoera.learning.v1";
      const raw=localStorage.getItem(key);
      const data=raw===null?{schema:1,answers:{}}:JSON.parse(raw);
      // If storage belongs to an unfamiliar schema, do not overwrite it.
      if(!data||data.schema!==1||!data.answers||typeof data.answers!=="object"||Array.isArray(data.answers))return;
      const answers=data.answers;
      const old=answers[q.id];
      const now=new Date().toISOString();
      const previousAttempts=Number.isSafeInteger(old?.attempts)&&old.attempts>0?old.attempts:0;
      // Historical rows lack the original result. Never guess their first attempt.
      const firstCorrect=typeof old?.firstCorrect==="boolean"?old.firstCorrect:(old?null:correct);
      const firstAnswered=typeof old?.firstAnswered==="string"?old.firstAnswered:(old?null:now);
      answers[q.id]={subject:q.subject,major:q.field_name,minor:q.topic_name,correct,
        attempts:previousAttempts+1,firstCorrect,firstAnswered,lastAnswered:now};
      localStorage.setItem(key,JSON.stringify(data));
    }catch(e){/* storage unavailable: keep quiz usable without changing prior records */}
  }
  const subjectOrder=["社会","理科","英語","国語","数学"];
  const groups=[...new Set(questions.map(q=>q.subject))].sort((a,b)=>{const x=subjectOrder.indexOf(a),y=subjectOrder.indexOf(b);return (x<0?99:x)-(y<0?99:y)});
  function clear(node){node.replaceChildren()}
  function makeButton(label,callback){const b=document.createElement("button");b.type="button";b.textContent=label;b.onclick=callback;return b}
  function publicUnitLabel(subject,unit){return subject==="国語"&&unit==="過去問実出題漢字"?"入試漢字・過去問参考演習":unit}
  function chooseSubject(subject){el("units").hidden=false;el("unit-title").textContent=subject+"｜単元を選ぶ";
    const container=el("unit-buttons");clear(container);
    const subset=questions.filter(q=>q.subject===subject);
    if(subject==="社会"){
      const fields=["地理","歴史","公民"].filter(f=>subset.some(q=>q.field_name===f));
      container.appendChild(makeButton("社会すべて（"+subset.length+"問）",()=>begin(subset)));
      for(const field of fields){const pool=subset.filter(q=>q.field_name===field);container.appendChild(makeButton(field+"（"+pool.length+"問）",()=>chooseSocialField(field,pool)))}
      return;
    }
    if(subject==="国語"){
      const groups=new Map();
      for(const q of subset){const key=JSON.stringify([q.display_major||q.field_name,q.display_minor||q.topic_name]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q)}
      container.appendChild(makeButton("すべての単元（"+subset.length+"問）",()=>begin(subset)));
      for(const [key,list] of groups)container.appendChild(makeButton(JSON.parse(key).map((part,i)=>i===1?publicUnitLabel(subject,part):part).join(" / ")+"（"+list.length+"問）",()=>begin(list)));
      return;
    }
    const units=[...new Set(subset.map(q=>q.topic_name||q.unit||"総合"))];
    container.appendChild(makeButton("すべての単元（"+subset.length+"問）",()=>begin(subset)));
    for(const unit of units){const list=subset.filter(q=>(q.topic_name||q.unit||"総合")===unit);container.appendChild(makeButton(unit+"（"+list.length+"問）",()=>begin(list)))}
  }

// BEGIN SOCIAL SECTION MODEL
function socialSectionKey(q){return JSON.stringify([q.display_chapter||"その他（分類確認中）",q.display_section||"分類確認中"])}
// Legacy links for the reviewed regional IDs only.
const SOCIAL_REGIONAL_LEGACY={"SC-SOC-GEO-GAP13-000014":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000012":["日本の諸地域","四国地方"],"SC-SOC-GAP49-000014":["日本の諸地域","四国地方"],"SC-SOC-GEO-GAP18-000044":["日本の諸地域","四国地方"],"SC-SOC-GAP49-000015":["日本の諸地域","四国地方"],"SC-SOC-GAP49-000006":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000009":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000010":["日本の諸地域","中国地方"],"SC-SOC-GEO-GAP18-000034":["日本の地域的特色","自然環境"],"SC-SOC-GAP49-000011":["日本の諸地域","四国地方"],"SC-SOC-GEO-000310":["日本の地域的特色","自然環境"],"SC-SOC-GEO-GAP18-000059":["日本の諸地域","中国地方"],"SC-SOC-GEO-GAP16-000007":["日本の諸地域","四国地方"],"SC-SOC-GEO-GAP16-000006":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000008":["日本の諸地域","中国地方"],"SC-SOC-GAP49-000013":["日本の諸地域","四国地方"]};
const SOCIAL_CONSOLIDATED_LEGACY={"SC-SOC-GAP49-000007":[["日本の諸地域","中国地方"],["日本の諸地域","中国・四国地方"]],"SC-SOC-GEO-GAP16-000009":[["日本の諸地域","沖縄地方"],["日本の諸地域","九州地方"]],"SC-SOC-GAP49-000017":[["日本の諸地域","沖縄地方"],["日本の諸地域","九州地方"]],"SC-SOC-GEO-000244":[["世界と日本の姿","地理の基礎"],["世界の諸地域","人口と社会"]],"SC-SOC-GEO-000064":[["世界と日本の姿","地理の基礎"],["世界と日本の姿","世界の姿"]]};
function socialLegacySection(q){
  if(q.field_name==="歴史"&&q.display_chapter==="二つの世界大戦"){
    if(q.display_section==="世界恐慌と戦争への道")return ["SHR-HS-HIS-20261129-SHO-001","SHR-HS-HIS-20261129-SHO-002","SHR-HS-HIS-20261129-SHO-003","SHR-HS-HIS-20261129-SHO-004","SHR-HS-HIS-20261129-SHO-005","SHR-HS-HIS-20261129-SHO-008","SHR-HS-HIS-20261129-SHO-009","SHR-HS-HIS-20261129-SHO-010","SHR-HS-HIS-20261129-SHO-015","SHR-HS-HIS-20261129-SHO-020"].includes(q.id)?["二つの世界大戦","昭和戦前・戦中"]:["二つの世界大戦","昭和戦前"];
    if(q.display_section==="日中戦争と第二次世界大戦")return ["二つの世界大戦","昭和戦前・戦中"];
  }
  if(q.field_name==="歴史"&&q.display_chapter==="原始・古代"&&q.display_section==="律令国家の成立と大陸交流")return ["原始・古代","飛鳥〜奈良時代"];
  const moved=Object.hasOwn(SOCIAL_CONSOLIDATED_LEGACY,q.id)?SOCIAL_CONSOLIDATED_LEGACY[q.id]:null;
  if(moved&&q.display_chapter===moved[1][0]&&q.display_section===moved[1][1])return moved[0];
  return q.display_section==="中国・四国地方"&&q.display_chapter==="日本の諸地域"&&Object.hasOwn(SOCIAL_REGIONAL_LEGACY,q.id)?SOCIAL_REGIONAL_LEGACY[q.id]:null;
}
function socialRangeMatch(q,sections,chapters,legacyMinor){
  const legacy=socialLegacySection(q);
  if(sections.length)return sections.includes(socialSectionKey(q))||(legacy!==null&&sections.includes(JSON.stringify(legacy)));
  if(chapters.length)return chapters.includes("all")||chapters.includes(q.display_chapter||"その他（分類確認中）")||(legacy!==null&&chapters.includes(legacy[0]));
  return legacyMinor==="all"||(q.topic_name||q.minor)===legacyMinor;
}
function sectionGroups(pool,order){
  const map=new Map();
  for(const q of pool){const [chapter,section]=JSON.parse(socialSectionKey(q));if(!map.has(chapter))map.set(chapter,new Map());const m=map.get(chapter);m.set(section,(m.get(section)||0)+1)}
  const rank=(a,list)=>list.includes(a)?list.indexOf(a):999;
  const secOrder=["旧石器時代","古代文明と交流","宗教の成立と交流","縄文時代","弥生時代","古墳時代","飛鳥時代","律令国家の成立と大陸交流","奈良時代","平安時代","原始・古代のまとめ","鎌倉時代","室町時代","戦国時代","安土桃山時代","江戸時代","幕末・開国","明治時代","大正時代","世界恐慌と戦争への道","日中戦争と第二次世界大戦","戦後の日本","高度経済成長","分類確認中"];
  return [...map].sort((a,b)=>rank(a[0],order)-rank(b[0],order)||a[0].localeCompare(b[0],"ja")).map(([chapter,m])=>[chapter,[...m].sort((a,b)=>rank(a[0],secOrder)-rank(b[0],secOrder)||a[0].localeCompare(b[0],"ja"))]);
}
// END SOCIAL SECTION MODEL
function renderSocialRange(container,pool,order,onChange,initial=true){
  const groups=sectionGroups(pool,order),leaves=[],parents=[];
  const btn=(text,fn)=>{const b=document.createElement("button");b.type="button";b.textContent=text;b.onclick=fn;return b};
  const label=(text,input)=>{const l=document.createElement("label");l.append(input,document.createTextNode(text));return l};
  const refresh=()=>{for(const [parent,children] of parents){const n=children.filter(x=>x.checked).length;parent.checked=n===children.length;parent.indeterminate=n>0&&n<children.length}onChange()};
  const setAll=value=>{for(const x of leaves)x.checked=value;refresh()};
  container.append(btn("すべて選択",()=>setAll(true)),btn("選択を解除",()=>setAll(false)));
  for(const [chapter,sections] of groups){
    const block=document.createElement("div");block.className="social-chapter";
    const parent=document.createElement("input");parent.type="checkbox";
    block.append(label(chapter+"（"+sections.reduce((n,x)=>n+x[1],0)+"問）",parent));
    const details=document.createElement("details"),summary=document.createElement("summary");summary.textContent="小単元を選ぶ";details.append(summary);const children=[];
    for(const [section,count] of sections){const c=document.createElement("input");c.type="checkbox";c.value=JSON.stringify([chapter,section]);c.className="social-section-choice";c.checked=initial;c.onchange=refresh;children.push(c);leaves.push(c);details.append(label(section+"（"+count+"問）",c))}
    parents.push([parent,children]);parent.onchange=()=>{children.forEach(c=>c.checked=parent.checked);refresh()};block.append(details);container.append(block);
  }
  refresh();
}
  function chooseSocialField(field,pool){
    const container=el("unit-buttons");clear(container);el("unit-title").textContent="社会 / "+field+"｜単元・テスト範囲を選ぶ";
    container.appendChild(makeButton("← 分野を選び直す",()=>chooseSubject("社会")));
    const range=document.createElement("div");range.className="social-range";
    const status=document.createElement("p");status.setAttribute("aria-live","polite");
    const selectedSections=()=>[...range.querySelectorAll(".social-section-choice:checked")].map(c=>c.value);
    const selectedPool=()=>{const keys=new Set(selectedSections());return pool.filter(q=>keys.has(socialSectionKey(q)))};
    const start=makeButton("選択した範囲で開始",()=>begin(selectedPool()));
    const refresh=()=>{const n=selectedPool().length;status.textContent="選択中："+n+"問";start.disabled=!n};
    container.append(range,status,start);renderSocialRange(range,pool,socialOrder[field]||[],refresh,false);
  }
  function begin(items,preserveOrder=false,basicBlocks=false){if(!items.length)return;hideGuideReturn();sessionPreserveOrder=preserveOrder;sessionBasicBlocks=basicBlocks;selected=preserveOrder?items.slice():items.slice().sort((a,b)=>(b.priority||0)-(a.priority||0));const note=el("basic-block-note");note.hidden=true;note.textContent="";if(basicBlocks){const requiredPriority=basicBlocks===3?3:1;const total=Math.floor(selected.length/5);let covered=0;for(let i=0;i<total*5;i+=5)if(selected.slice(i,i+5).some(q=>q.priority===requiredPriority))covered++;if(covered<total){note.textContent=(requiredPriority===3?"重要問題（★★★）":"基本問題（★1）")+"の候補が限られるため、5問ずつの"+total+"組中"+covered+"組に配置しています。";note.hidden=false}}sessionBase=selected.slice();sessionAnswers=[];sessionSkipped=[];current=0;score=0;el("results").hidden=true;el("selector").hidden=true;el("quiz").hidden=false;show()}
  let verifiedGuideOrigin=null;
  function hideGuideReturn(){const link=el("return-guide");link.hidden=true;link.removeAttribute("href")}
  async function refreshGuideReturn(){
    hideGuideReturn();
    const single=(key,value)=>params.getAll(key).length===1&&params.get(key)===value;
    if(!single("from","configure")||!single("subject","国語")||!single("classification","jp-v2")||!single("mode","normal")||params.getAll("guide_id").length!==1||params.getAll("range").length!==1)return;
    const id=params.get("guide_id");
    if(!/^JPN-[0-9]{3}$/.test(id))return;
    let range;try{range=JSON.parse(params.get("range"))}catch{return}
    if(!Array.isArray(range)||range.length!==2||range.some(v=>typeof v!=="string"||!v))return;
    const snapshot=selected;
    if(!snapshot.length||!snapshot.every(q=>q.subject==="国語"&&selectedRangeMatch(q,[range],"jp-v2")))return;
    const key=JSON.stringify([id,range]);
    try{
      if(verifiedGuideOrigin!==key){
        const response=await fetch("/assets/editorial/guides-v2.json",{cache:"no-store",signal:AbortSignal.timeout(5000)});
        if(!response.ok)return;
        const data=await response.json();
        if(!Array.isArray(data?.guides))return;
        const matches=data.guides.filter(g=>g?.id===id);
        if(matches.length!==1||matches[0].subject!=="国語"||JSON.stringify(matches[0].path)!==JSON.stringify(range))return;
        verifiedGuideOrigin=key;
      }
      if(selected!==snapshot||el("results").hidden)return;
      const link=el("return-guide");link.href="/study-guides.html?"+new URLSearchParams({id});link.hidden=false;
    }catch{/* Optional navigation must not interrupt results or review. */}
  }
  function showResults(){el("quiz").hidden=true;el("unit-video").hidden=true;el("results").hidden=false;const total=sessionAnswers.length;const wrong=sessionAnswers.filter(x=>!x.correct);const skipped=sessionSkipped.length;const pct=total?Math.round(score/total*100):null;const japanese=selected.length>0&&selected.every(q=>q.subject==="国語");el("result-score").classList.toggle("jpn-total",japanese);const accuracy=el("result-accuracy");accuracy.hidden=!japanese;accuracy.textContent="";
    if(japanese){el("result-score").textContent=total?"全"+selected.length+"問中 "+score+"問正解":"全"+selected.length+"問・未回答";el("result-detail").textContent="正解 "+score+"問　・　間違い "+wrong.length+"問　・　スキップ "+skipped+"問";accuracy.textContent=total?"回答した"+total+"問の正答率："+pct+"%":"回答した問題がないため正答率なし"}
    else{el("result-score").textContent=total?score+" / "+total+"問":"未回答";el("result-detail").textContent="正答率 "+(pct===null?"—":pct+"%")+"　・　間違い "+wrong.length+"問　・　スキップ "+skipped+"問";}el("result-mistakes").textContent=skipped?"飛ばした問題は未回答のままです。復習できます。":wrong.length?"間違えた問題から復習できます。":"全問正解！次は別の単元にも挑戦しましょう。";el("review-wrong").hidden=wrong.length===0;el("review-skipped").hidden=skipped===0;window.scrollTo(0,0);void refreshGuideReturn()}
  el("review-wrong").onclick=()=>{const wrongIds=new Set(sessionAnswers.filter(x=>!x.correct).map(x=>x.id));begin(selected.filter(q=>wrongIds.has(q.id)))};
  el("review-skipped").onclick=()=>{const ids=new Set(sessionSkipped);begin(selected.filter(q=>ids.has(q.id)))};
  el("retry-all").onclick=()=>begin(sessionBase,sessionPreserveOrder,sessionBasicBlocks);
  function renderProgress(){el("progress").textContent=(current+1)+" / "+selected.length+" 問　・　正解 "+score+" 問";}
  function show(){const q=selected[current];renderBookmark(q);el("mark-status").textContent="";el("unit-video").hidden=!q.video_url;el("video-unit").textContent=q.subject+" / "+(q.display_major||q.field_name)+" / "+publicUnitLabel(q.subject,q.display_minor||q.display_section||q.topic_name);if(q.video_url)el("video-link").href=q.video_url;else el("video-link").removeAttribute("href");renderProgress();el("question").textContent=q.q;const priorityLabel=q.subject==="国語"?"学習優先度（暫定）":"重要度";el("question-priority").textContent=q.priority?priorityLabel+" "+"★".repeat(q.priority):priorityLabel+" 未評価";
    clear(el("choices"));el("answer").textContent="";el("next").hidden=true;el("skip-question").hidden=false;
    q.options.forEach((option,i)=>{const b=makeButton(String.fromCharCode(65+i)+". "+option,()=>{const correct=option===q.answer;if(correct){score++;if(q.subject==="国語")renderProgress()}sessionAnswers.push({id:q.id,correct});saveLearningAnswer(q,correct);el("skip-question").hidden=true;
      for(const c of el("choices").children){c.disabled=true;if(c.dataset.value===q.answer)c.classList.add("ok")}
      if(!correct)b.classList.add("bad");renderAnswer(q,correct?"✓ 正解":"✕ 不正解");
      el("next").hidden=false;el("next").textContent=current===selected.length-1?"結果を見る":"次の問題へ"});
      b.dataset.value=option;el("choices").appendChild(b)})}
  function advance(){if(current===selected.length-1){showResults()}else{current++;show()}}
  function renderAnswer(q,label){const panel=el("answer");panel.replaceChildren();const headline=document.createElement("strong");headline.textContent=label+"　正解："+q.answer;panel.append(headline);if(q.ex){const detail=document.createElement("div");detail.textContent=q.ex;detail.style.marginTop="10px";panel.append(detail)}if(q.answer_image_url){const fig=document.createElement("figure");fig.className="answer-figure";const image=document.createElement("img");image.src=q.answer_image_url;image.alt=q.answer_image_alt;image.width=q.answer_image_width||640;image.height=q.answer_image_height||460;const caption=document.createElement("figcaption");caption.textContent=q.answer_image_caption||"SHIRUNOERA 作成・解説用模式図";image.addEventListener("error",()=>fig.remove(),{once:true});fig.append(image,caption);panel.append(fig)}}
  el("skip-question").onclick=()=>{if(el("quiz").hidden||el("skip-question").hidden)return;const q=selected[current];if(!q)return;sessionSkipped.push(q.id);el("skip-question").hidden=true;for(const c of el("choices").children){c.disabled=true;if(c.dataset.value===q.answer)c.classList.add("ok")}renderAnswer(q,"未回答・スキップ");el("next").hidden=false;el("next").textContent=current===selected.length-1?"結果を見る":"次の問題へ"};
  el("next").onclick=advance;
  el("back").onclick=()=>{if((params.get("from")==="configure"||params.has("scope_preview"))&&groups.includes(requested)){location.assign("/high-school?"+new URLSearchParams({subject:requested}));return}el("quiz").hidden=true;el("unit-video").hidden=true;el("results").hidden=true;el("selector").hidden=false};
  if(!groups.length){el("empty").hidden=false}
  for(const subject of groups){const count=questions.filter(q=>q.subject===subject).length;el("subjects").appendChild(makeButton(subject+"（"+count+"問）",()=>chooseSubject(subject)))}
  // Keep fixed-set membership and use each basic item at most once.
  // Spread basic items across consecutive five-question blocks before filling them.
  function balanceFiveQuestionBlocks(items,requiredPriority=1){
    const rank=q=>Number.isInteger(q.priority)?q.priority:0;
    const sorted=items.slice().sort((a,b)=>rank(b)-rank(a));
    const basics=sorted.filter(q=>q.priority===requiredPriority),others=sorted.filter(q=>q.priority!==requiredPriority);
    const complete=Math.floor(items.length/5),tail=items.length%5;
    const blocks=Array.from({length:complete+(tail?1:0)},(_,i)=>({items:[],capacity:i<complete?5:tail}));
    // Reserve stars for actual consecutive full blocks before the incomplete tail.
    // A 22-item run must be 5+5+5+5+2, not five approximately equal groups.
    for(let i=0;i<complete&&basics.length;i++)blocks[i].items.push(basics.shift());
    for(const q of [...others,...basics]){
      const block=blocks.filter(b=>b.items.length<b.capacity).sort((a,b)=>a.items.length-b.items.length)[0];
      block.items.push(q);
    }
    return blocks.flatMap(block=>block.items.sort((a,b)=>rank(b)-rank(a)));
  }

  // Mix new questions with recent mistakes; avoid always serving the first ten rows.
  function selectQuizQuestions(pool,limit,ensureBasic=false,requiredPriority=1){
    let history={};
    try{
      const raw=localStorage.getItem("shirunoera.learning.v1");
      const state=raw?JSON.parse(raw):null;
      if(state?.schema===1&&state.answers&&typeof state.answers==="object"&&!Array.isArray(state.answers))history=state.answers;
    }catch(e){/* quizzes remain usable without browser storage */}
    const incorrect=[],unseen=[],previouslyCorrect=[];
    for(const q of pool){
      const past=history[q.id];
      if(past&&past.correct===false)incorrect.push(q);
      else if(past&&past.correct===true)previouslyCorrect.push(q);
      else unseen.push(q);
    }
    const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a};
    const rank=q=>Number.isInteger(q.priority)?q.priority:0;
    for(const group of [incorrect,unseen,previouslyCorrect])shuffle(group).sort((a,b)=>rank(a)-rank(b));
    const chosen=[];
    // One earlier mistake for roughly every two unattempted items.
    while(chosen.length<limit&&(incorrect.length||unseen.length)){
      const preferred=chosen.length%3===0?incorrect:unseen;
      const alternative=preferred===incorrect?unseen:incorrect;
      chosen.push((preferred.length?preferred:alternative).pop());
    }
    while(chosen.length<limit&&previouslyCorrect.length)chosen.push(previouslyCorrect.pop());
    // Reserve as many distinct basic items as possible for complete five-question blocks.
    // Preserve the history-aware choice, replacing only the minimum number of non-basic items.
    if(ensureBasic&&[5,10,20].includes(limit)&&chosen.length===limit&&(requiredPriority===3||pool.every(q=>q.subject==="国語"))){
      const target=Math.min(limit/5,pool.filter(q=>q.priority===requiredPriority).length);
      let missing=Math.max(0,target-chosen.filter(q=>q.priority===requiredPriority).length);
      const groupOf=q=>history[q.id]?.correct===false?0:history[q.id]?.correct===true?2:1;
      const groups=[incorrect,unseen,previouslyCorrect];
      while(missing>0){
        const candidates=groups.map(group=>group.find(q=>q.priority===requiredPriority)).filter(Boolean);
        const basic=candidates.find(q=>chosen.some(x=>x.priority!==requiredPriority&&groupOf(x)===groupOf(q)))||candidates[0];
        if(!basic)break;
        const counts=[0,0,0];
        for(const q of chosen)counts[groupOf(q)]++;
        const replaceOrder=chosen.map((q,i)=>({q,i,group:groupOf(q)})).filter(x=>x.q.priority!==requiredPriority).sort((a,b)=>
          Number(b.group===groupOf(basic))-Number(a.group===groupOf(basic))||
          Number(b.group===2)-Number(a.group===2)||
          counts[b.group]-counts[a.group]||rank(a.q)-rank(b.q)||b.i-a.i);
        if(!replaceOrder.length)break;
        chosen[replaceOrder[0].i]=basic;
        const group=groups[groupOf(basic)];
        group.splice(group.indexOf(basic),1);
        missing--;
      }
    }
    return shuffle(chosen).sort((a,b)=>rank(b)-rank(a));
  }

  // Explicit range filters are additive, and never fall back to all on malformed input.
  function selectedRangeMatch(q,ranges,japaneseDisplayMode=false){
    const path=q.subject==="社会"?[q.field_name,q.display_chapter||"その他（分類確認中）",q.display_section||"分類確認中"]:[q.field_name,q.topic_name];
    if(q.subject==="数学"&&q.field_name==="数と式"&&q.topic_name==="規則性")path.push(q.grade||"学年確認中");
    const legacy=q.subject==="社会"?socialLegacySection(q):null;
    const paths=q.subject==="国語"&&japaneseDisplayMode?[japaneseDisplayMode==="jp-v1"?[q.legacy_display_major||q.display_major||q.field_name,q.legacy_display_minor||q.display_minor||q.topic_name]:[q.display_major||q.field_name,q.display_minor||q.topic_name]]:legacy?[path,[q.field_name,...legacy]]:[path];
    return ranges.some(prefix=>Array.isArray(prefix)&&prefix.length>0&&paths.some(p=>prefix.length<=p.length&&prefix.every((v,i)=>typeof v==="string"&&v===p[i])));
  }
  const params=new URLSearchParams(location.search);
  const requested=params.get("subject");
  if(requested&&groups.includes(requested)){
    chooseSubject(requested);
    const major=params.get("major")||"all",minor=params.get("unit")||"all",count=params.get("count")||"10";
    const chapters=params.getAll("chapter"),sections=params.getAll("section");
    const ranges=params.getAll("range").map(value=>{try{return JSON.parse(value)}catch(e){return null}});
    const mode=params.get("mode")||"normal",data=modeData(mode);
    const pool=questions.filter(q=>modeMatch(q,mode,data)&&q.subject===requested&&(params.has("range")?selectedRangeMatch(q,ranges,["jp-v1","jp-v2"].includes(params.get("classification"))?params.get("classification"):false):((major==="all"||q.field_name===major)&&(requested==="社会"?socialRangeMatch(q,sections,chapters,minor):(minor==="all"||q.topic_name===minor)))));
    const limit=count==="all"?pool.length:Math.min(pool.length,["5","10","20"].includes(count)?Number(count):10);
    const fixedReading=requested==="国語"&&mode==="normal"&&count==="all"&&pool.length===30&&["JPN-READ-SET-1","JPN-READ-SET-2"].includes(params.get("practice_set"));
    const basicPolicy=requested==="国語"&&mode==="normal"&&["5","10","20"].includes(count)&&limit===Number(count)&&!params.has("practice_set");
    const ionPolicy=mode==="normal"&&[5,10,20].includes(limit)&&["5","10","20"].includes(count)&&limit===Number(count)&&!params.has("practice_set")&&pool.length>0&&pool.every(q=>q.subject==="理科"&&q.field_name==="化学"&&q.topic_name==="イオン・中和");
    const mathGradePolicy=mode==="normal"&&(count==="all"||([5,10,20].includes(limit)&&limit===Number(count)))&&!params.has("practice_set")&&ranges.length>0&&ranges.every(r=>Array.isArray(r)&&r.length===3&&r[0]==="数と式"&&r[1]==="規則性"&&["中1","中2","中3"].includes(r[2]))&&pool.length>0&&pool.every(q=>q.subject==="数学"&&q.field_name==="数と式"&&q.topic_name==="規則性");
    const starPolicy=ionPolicy||mathGradePolicy;
    const longBasic=basicPolicy&&limit>5;
    if(limit>0){
      const items=count==="all"?pool:selectQuizQuestions(pool,limit,basicPolicy||starPolicy,starPolicy?3:1);
      begin(fixedReading||longBasic||starPolicy?balanceFiveQuestionBlocks(items,starPolicy?3:1):items,fixedReading||longBasic||starPolicy,starPolicy?3:longBasic);
    }
    else if(params.has("mode")||params.has("range")){el("units").hidden=true;el("subjects").hidden=true;const msg=el("mode-empty");msg.hidden=false;msg.textContent="条件に合う問題がありません。";const a=document.createElement("a");a.href="/high-school?"+new URLSearchParams({subject:requested});a.textContent=" 出題条件を選び直す";msg.append(a)}
  }
  </script></body></html>`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if(request.method==="GET"&&url.pathname===ANSWER_IMAGE_PATH)return new Response(ICE_AGE_DIAGRAM,{headers:{"Content-Type":"image/svg+xml; charset=utf-8","X-Content-Type-Options":"nosniff","Cache-Control":"public, max-age=86400","Content-Security-Policy":"default-src 'none'; style-src 'none'; sandbox"}});
    if(request.method==="GET"&&url.pathname===CHIPPED_STONE_IMAGE_PATH)return new Response(CHIPPED_STONE_DIAGRAM,{headers:{"Content-Type":"image/svg+xml; charset=utf-8","X-Content-Type-Options":"nosniff","Cache-Control":"public, max-age=86400","Content-Security-Policy":"default-src 'none'; style-src 'none'; sandbox"}});

    // Review candidates are private to the release process, never public assets.
    // Block direct access to the old unreviewed embedded question bank.
    if (url.pathname === "/legacy-study.html") return new Response("Not found", {status:404,headers:{"Cache-Control":"no-store"}});
    if (request.method === "GET" && url.pathname === "/study.html") {
      let previewScope;
      try{previewScope=previewStudyScope(url.searchParams)}catch(_){
        return new Response("学習範囲の指定が正しくありません。",{status:400,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
      }
      try {
        const upstream=await fetch(PUBLIC_URL,{signal:AbortSignal.timeout(5000)});
        if(!upstream.ok)throw Error("Public data unavailable");
        const csv=await upstream.text();
        const approved=currentStudyQuestions(csv);
        // The normal home configuration always chooses one subject and returns to the
        // full catalog on Back. Keep all of that subject's questions for range aliases,
        // multi-unit selections, unseen/wrong/marked modes and the existing quiz picker.
        // Old direct links, ambiguous parameters and empty subjects keep the old behavior.
        const params=url.searchParams;
        const configuredSubject=params.getAll("from").length===1&&params.get("from")==="configure"&&params.getAll("subject").length===1?params.get("subject"):null;
        const deliveryScope=previewScope||(["国語","数学","英語","理科","社会"].includes(configuredSubject)&&approved.some(q=>q.subject===configuredSubject)?{kind:"subject",subject:configuredSubject}:null);
        let readingSet;
        try{readingSet=japaneseReadingSet(params,approved)}catch(_){return new Response("演習セットの指定が正しくありません。",{status:400,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}})}
        if(readingSet!==null){
          if(readingSet.length!==30)return new Response("現在、この演習セットの全30問を確認できません。解説ページから再確認してください。",{status:409,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
          return new Response(approvedOnlyHtml(readingSet),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
        }
        const scoped=filterPreviewStudy(approved,deliveryScope);
        if(previewScope&&!scoped.length)return new Response("指定された範囲に公開問題がありません。",{status:404,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
        return new Response(deliveryScope?approvedOnlyHtml(scoped):approvedOnlyHtml(approved),{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
      } catch (_) {
        studyValidatedSnapshot=null;
        return new Response("監査済み教材を読み込めません。公開を一時停止しています。",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
      }
    }
    if (url.pathname === "/data/staging" || url.pathname.startsWith("/data/staging/")) {
      return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
    }

    // Compact live lesson counts; keep the exact global approved-only validation.
    if (request.method === "GET" && url.pathname === "/api/lesson-counts.json") {
      const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
      try {
        const upstream=await fetch(PUBLIC_URL,{signal:AbortSignal.timeout(5000)});
        if(!upstream.ok)throw Error("Public data unavailable");
        const csv=await upstream.text();
        if(csv.length>MAX_PUBLIC_CSV_CHARS)throw Error("Public data too large");
        const approved=parsePublicCsv(csv),counts=new Map();
        for(const q of approved){
          if(q.subject!=="社会"||q.field_name!=="歴史")continue;
          const d=socialDisplay(q);
          if(typeof d.display_chapter!=="string"||!d.display_chapter.trim()||d.display_chapter.length>80||typeof d.display_section!=="string"||!d.display_section.trim()||d.display_section.length>80)continue;
          const key=JSON.stringify([q.field_name,d.display_chapter,d.display_section]);
          counts.set(key,(counts.get(key)||0)+1);
        }
        return new Response(JSON.stringify({schema:1,counts:[...counts].map(([key,count])=>({path:JSON.parse(key),count}))}),{headers});
      }catch(_){
        return new Response(JSON.stringify({error:"Published lesson counts unavailable"}),{status:503,headers});
      }
    }

    // Public catalog for live subject/unit counts and exact learning-coverage denominators.
    // Use the same strict parser as the approved-only quiz. Do not expose private sheets.
    if (request.method === "GET" && ["/api/question-catalog.json","/api/question-catalog.csv"].includes(url.pathname)) {
      const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
      try {
        const upstream=await fetch(PUBLIC_URL,{signal:AbortSignal.timeout(5000)});
        if(!upstream.ok)throw Error("Public data unavailable");
        const csv=await upstream.text();
        if(csv.length>MAX_PUBLIC_CSV_CHARS)throw Error("Public data too large");
        const approved=parsePublicCsv(csv);
        if(url.pathname==="/api/question-catalog.csv"){
          const columns=["id","subject","major","minor","display_chapter","display_section","priority"];
          const escapeCsv=v=>'"'+String(v??"").replace(/"/g,'""')+'"';
          const lines=approved.map(q=>{const d=socialDisplay(q);return [q.id,q.subject,q.field_name,q.topic_name,d.display_chapter,d.display_section,questionPriority(q)].map(escapeCsv).join(",")});
          return new Response(columns.join(",")+"\n"+lines.join("\n")+"\n",{headers:{...headers,"Content-Type":"text/csv; charset=utf-8"}});
        }
        const display=url.searchParams.get("display");
        const questions=approved.map(q=>({id:q.id,subject:q.subject,major:q.field_name,minor:q.topic_name,...(display==="2"&&q.subject==="数学"&&q.field_name==="数と式"&&q.topic_name==="規則性"?{grade:q.grade}:{}),...(["1","2"].includes(display)?{...socialDisplay(q),...japaneseDisplay(q,display==="1"?1:2)}:{})}));
        return new Response(JSON.stringify({schema:1,questions}),{headers});
      } catch (_) {
        return new Response(JSON.stringify({error:"Published catalog unavailable"}),{status:503,headers});
      }
    }

    // Phase 1: exact source-unit JSON. Existing study routes are unchanged.
    // Upstream remains a single approved CSV; this endpoint reduces client payload only.
    if (request.method === "GET" && url.pathname === "/api/unit-questions.json") {
      const headers={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
      const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
      const keys=["subject","grade","major","minor"];
      const scope=Object.fromEntries(keys.map(k=>[k,url.searchParams.get(k)]));
      if(keys.some(k=>url.searchParams.getAll(k).length!==1||!scope[k]||scope[k].length>128||scope[k]!==scope[k].trim()) ||
         !["国語","数学","英語","理科","社会"].includes(scope.subject)){
        return reply({error:"Specify one exact subject, grade, major and minor"},400);
      }
      try {
        const upstream=await fetch(PUBLIC_URL,{signal:AbortSignal.timeout(5000)});
        if(!upstream.ok)throw Error("Public data unavailable");
        const csv=await upstream.text();
        if(csv.length>MAX_PUBLIC_CSV_CHARS)throw Error("Public data too large");
        // Validate every row before filtering; an invalid unrelated row must also fail closed.
        const approved=parsePublicCsv(csv);
        const questions=approved.filter(q=>q.subject===scope.subject&&q.grade===scope.grade&&q.field_name===scope.major&&q.topic_name===scope.minor)
          .map(q=>({...q,...socialDisplay(q),...japaneseDisplay(q),...publishedExplanation(q),...answerImage(q),priority:questionPriority(q)}));
        return reply({schema:1,scope,questions});
      } catch (_) {
        return reply({error:"Published unit unavailable"},503);
      }
    }

    // Only the separately reviewed WEB QUESTIONS publication sheet is readable here.
    if (request.method === "GET" && url.pathname === "/api/questions.csv") {
      const urlCsv = "https://docs.google.com/spreadsheets/d/1WFYJ-a5V1GBZzr99yglB4MUaW29z-qBze6cZ5m4cM8g/export?format=csv&gid=343531822";
      try {
        const upstream = await fetch(urlCsv, { headers: { Accept: "text/csv" } });
        if (!upstream.ok) throw new Error("csv unavailable");
        const csv = await upstream.text();
        const legacyCsv=legacyPublicCsv(csv);
        return new Response(legacyCsv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Cache-Control": "no-store" } });
      } catch (_) {
        return new Response("Question feed unavailable", { status: 503, headers: { "Cache-Control": "no-store" } });
      }
    }

    if (request.method === "GET" && ["/", "/index.html", "/high-school", "/high-school/"].includes(url.pathname)) {
      const homeUrl = new URL(url.pathname.startsWith("/high-school") ? "/home-v2.html" : "/portal.html", url.origin);
      const response = await env.ASSETS.fetch(new Request(homeUrl.toString(), request));
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
      headers.set("Pragma", "no-cache");
      headers.set("Expires", "0");
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }

    if (request.method === "GET" && url.pathname === "/study.html") {
      const legacyUrl = new URL("/legacy-study.html", url.origin);
      const response = await env.ASSETS.fetch(new Request(legacyUrl.toString(), request));
      const headers = new Headers(response.headers);
      headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
      headers.set("Pragma", "no-cache");
      headers.set("Expires", "0");
      // Extend the existing question bank without altering its UI; on failure retain the legacy questions.
      let html = await response.text();
      // Roll out one verified public question on the ordinary learning route.
      // The opt-in preview can test all published questions before wider rollout.
      try {
        html = await addPublishedQuestions(html);
      } catch (_) { /* preserve the working legacy questions on malformed public data */ }
      // HTML length changes when approved questions are appended; stale asset headers must not be reused.
      headers.delete("Content-Length");
      headers.delete("Content-Encoding");
      headers.delete("ETag");
      const clean = new Response(html, { status: response.status, statusText: response.statusText, headers });

      const mode = url.searchParams.get("mode") || "";
      const subject = url.searchParams.get("subject") || "";
      const safeMode = JSON.stringify(mode);
      const safeSubject = JSON.stringify(subject);

      return new HTMLRewriter()
        .on("html", {
          element(element) {
            element.setAttribute("data-study-v2-worker", "20261011-10");
            element.prepend('<link rel="stylesheet" href="/study-v2.css?v=20261011-13"><meta name="study-v2-worker" content="20261011-10">', { html:true });
            element.append(`
<a id="study-home-fab" href="/" aria-label="Study COMPASSホームへ戻る" style="position:fixed;right:12px;bottom:calc(82px + env(safe-area-inset-bottom));z-index:2147483647;display:flex;align-items:center;gap:6px;padding:10px 13px;border-radius:999px;text-decoration:none;background:linear-gradient(135deg,#1769ff,#31d7ff);color:#00101b;font:800 12px/1 -apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;border:1px solid rgba(204,219,224,.62);box-shadow:0 0 22px rgba(0,168,255,.38),0 8px 24px rgba(0,0,0,.32)">⌂ ホーム</a>
<script>
(function(){
  const mode = ${safeMode};
  const subject = ${safeSubject};

  function enhance(){
    if(document.body){
      document.body.classList.add("study-v2-runtime");
      const quiz=!!document.querySelector(".quiz");
      const result=!!document.querySelector(".result");
      const selection=!!document.querySelector(".selection");
      document.body.classList.toggle("study-quiz-active",quiz);
      document.body.classList.toggle("study-result-active",result);
      document.body.classList.toggle("study-selection-active",selection);
      document.body.classList.toggle("study-flash-active",!!document.querySelector(".flash-study"));
      document.body.classList.toggle("study-question-only-active",!!document.querySelector(".question-only"));
      const navEl=document.getElementById("nav");
      const navHidden=!!(navEl && navEl.classList.contains("hidden"));
      document.body.classList.toggle("study-nav-hidden",navHidden);
      // Keep one visible Home control: bottom navigation when available,
      // floating return button only while the learning navigation is hidden.
      const homeFab=document.getElementById("study-home-fab");
      if(homeFab){
        homeFab.hidden=!navHidden;
        homeFab.style.display=navHidden?"flex":"none";
      }
    }
    document.documentElement.classList.add("study-v2-runtime-root");
    const navHome=document.querySelector("#nav>div button:first-child");
    if(navHome){
      navHome.setAttribute("onclick","location.href='/'");
      navHome.setAttribute("aria-label","Study COMPASSホームへ戻る");
    }

    document.querySelectorAll("button.text-button").forEach(btn=>{
      const txt=(btn.textContent||"").trim();
      if(txt==="ホームへ戻る"||txt==="← ホームへ戻る"){
        btn.textContent=txt.startsWith("←")?"← 学習トップへ戻る":"学習トップへ戻る";
      }
    });

    document.querySelectorAll(".subject-tile").forEach(el=>{
      const t=(el.textContent||"");
      const icon=el.querySelector(".subject-icon");
      if(!icon) return;
      let code="";
      if(t.includes("国語")) code="JPN";
      else if(t.includes("数学")) code="MAT";
      else if(t.includes("英語")) code="ENG";
      else if(t.includes("理科")) code="SCI";
      else if(t.includes("社会")) code="SOC";
      if(code && icon.textContent!==code) icon.textContent=code;

      const label=el.querySelector("b");
      const meta=el.querySelector("small");
      if(!label||!meta||meta.dataset.v2Split==="1") return;

      const subjectName=(label.textContent||"").trim();
      const subjectMap={
        "国語":["漢字・語句・文法"],
        "数学":["数式・関数・図形"],
        "英語":["英単語・文法"],
        "理科":["生物・化学・物理・地学"],
        "社会":["歴史・地理・公民"]
      };

      if(subjectMap[subjectName]){
        const raw=(meta.textContent||"").trim();
        const m=raw.match(/(\d[\d,]*)\s*問/);
        const count=m?m[1]+"問":"";
        meta.innerHTML='<span class="subject-desc">'+subjectMap[subjectName][0]+'</span>'+(count?'<span class="subject-count">'+count+'</span>':'');
        meta.dataset.v2Split="1";
      }else if(subjectName==="問題だけ10問"||subjectName==="今日の10問"||subjectName==="フラッシュカード20枚"){
        const raw=(meta.textContent||"").trim();
        if(raw.includes("。")){
          const parts=raw.split("。").map(x=>x.trim()).filter(Boolean);
          meta.innerHTML=parts.map(x=>'<span class="subject-desc">'+x+'</span>').join("");
        }else if(raw.includes("・")){
          const parts=raw.split("・").map(x=>x.trim()).filter(Boolean);
          meta.innerHTML=parts.map(x=>'<span class="subject-desc">'+x+'</span>').join("");
        }
        meta.dataset.v2Split="1";
      }
    });
  }

  function scheduleEnhance(){
    requestAnimationFrame(enhance);
  }

  if(typeof window.mount==="function" && !window.mount.__studyV2Wrapped){
    const originalMount=window.mount;
    const wrappedMount=function(html){
      const out=originalMount(html);
      scheduleEnhance();
      return out;
    };
    wrappedMount.__studyV2Wrapped=true;
    window.mount=wrappedMount;
  }
  enhance();

  function clickByLabel(labels){
    const els=Array.from(document.querySelectorAll("button,a,[role=button],[onclick],.subject-tile")).filter(el=>{
      const s=getComputedStyle(el),r=el.getBoundingClientRect();
      return s.display!=="none"&&s.visibility!=="hidden"&&r.width>0&&r.height>0;
    });
    for(const label of labels){
      const exact=els.find(el=>(el.textContent||"").trim()===label);
      if(exact){ exact.click(); return true; }
      const partial=els.filter(el=>(el.textContent||"").includes(label)).sort((a,b)=>(a.textContent||"").length-(b.textContent||"").length);
      if(partial[0]){ partial[0].click(); return true; }
    }
    return false;
  }

  function courseReady(expectedIndex){
    const buttons=Array.from(document.querySelectorAll(".selection .mode-switch button"));
    return buttons.length===3 && !!buttons[expectedIndex]?.classList.contains("active");
  }
  function activateMode(target,index){
    if(typeof window.setStudyMode!=="function")return false;
    if(!courseReady(index))window.setStudyMode(target);
    enhance();
    return courseReady(index);
  }
  function applyRoute(){
    try{
      let ready=false;
      if(mode==="qa")ready=activateMode("mcq",0);
      else if(mode==="flashcards")ready=activateMode("flashcard",2);
      else if(mode==="questions")ready=activateMode("question",1);
      else if(mode==="history" && typeof window.dashboard==="function"){
        if(!document.querySelector("#view .eyebrow") || !document.querySelector("#view .eyebrow")?.textContent?.includes("YOUR LEARNING MAP"))window.dashboard();
        enhance();
        ready=!!document.querySelector("#view .eyebrow")?.textContent?.includes("YOUR LEARNING MAP");
      }else if(subject)ready=clickByLabel([subject]);
      else ready=!mode;
      if(ready && document.body)document.body.setAttribute("data-study-route-ready",mode||"default");
      return ready;
    }catch(e){return false;}
  }

  let n=0;
  let routeApplied=false;
  const timer=setInterval(()=>{
    n++;
    scheduleEnhance();
    if(!routeApplied) routeApplied=applyRoute();
    if(routeApplied){ clearInterval(timer); return; }
    if(n>60){
      clearInterval(timer);
      const view=document.getElementById("view");
      if(view && !document.getElementById("study-route-recovery")){
        const notice=document.createElement("div");
        notice.id="study-route-recovery";
        notice.setAttribute("role","status");
        notice.style.cssText="margin:12px;padding:16px;border:1px solid #31d7ff;border-radius:14px;background:#08203a;color:#f4f7fb;font-size:14px;line-height:1.7";
        notice.innerHTML='<b>学習ページの準備に時間がかかっています。</b><div>下のリンクから再読み込みしてください。</div><a href="/study.html?mode=qa" style="color:#72dfff;text-decoration:underline">一問一答を開き直す</a>　<a href="/" style="color:#72dfff;text-decoration:underline">ホームへ戻る</a>';
        view.prepend(notice);
      }
    }
  },200);
})();
</script>`, { html:true });
          }
        })
        .transform(clean);
    }

    return env.ASSETS.fetch(request);
  }
};
