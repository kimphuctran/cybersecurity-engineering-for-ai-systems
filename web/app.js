'use strict';
const labs={monitoring:{name:'Sequential monitoring',title:'Sequential anomaly monitoring',intro:'Calibrate the alarm rate over complete observation episodes.',exercise:'Compare EWMA, CUSUM, Shewhart and Fusion under a nominal population and a shifted population.',objective:'Explain the distinction between episode false alarms and probability of attack.',fields:[['scenario','Scenario',['Abrupt mean','Nominal','Gradual mean','Scale change','Dependence stress','Tail stress']],['method','Chart',['EWMA','Shewhart','CUSUM','Fusion']],['alpha','Target episode error',.05,.01,.2,.01]],chart:'Score trajectory and calibrated threshold'},thermal:{name:'Industrial cold chain',title:'Industrial cold-chain safety',intro:'Examine how observation and response delays affect a simulated thermal deadline.',exercise:'Vary the review delay and sampling interval until the engineering limit is exceeded.',objective:'Distinguish a conservative timing bound from a sampled trajectory.',fields:[['tau','Warming constant (min)',30,10,90,5],['sampling','Sample interval (min)',1,.25,5,.25],['review','Review delay (min)',2,0,10,.25]],chart:'Temperature under three response policies'},authority:{name:'Execution governance',title:'Governed execution and authorization',intro:'Evaluate the exact request, approval, evidence and local execution boundary.',exercise:'Run a valid request, then test revoked authority, changed artifacts and duplicate execution.',objective:'Explain why a committed intention is not sufficient authority to execute.',fields:[['scenario','Request scenario',['Valid request','Expired approval','Changed artifact','Revoked policy','Stale observation','Duplicate execution']]],chart:'Execution decision trace'},learned:{name:'Learned anomaly evidence',title:'Learned anomaly evidence',intro:'Train an Isolation Forest using normal observations only.',exercise:'Adjust the shift magnitude and target false positive rate; inspect the confusion matrix.',objective:'Separate calibration, test evaluation and explanation of a deviation.',fields:[['shift','Shift magnitude',2,0,5,.25],['alpha','Target error',.05,.01,.2,.01]],chart:'Held-out scores and decision threshold'},recovery:{name:'Fleet recovery',title:'Qualified fleet recovery',intro:'Balance site availability, remote exposure and limited supervision.',exercise:'Compare immediate, blanket and staged recovery with different staffing and gateway delays.',objective:'Quantify service continuity without granting unqualified remote authority.',fields:[['staff','Local supervisors',2,0,12,1],['delay','Gateway delay (min)',20,0,90,5]],chart:'Cumulative sites restored'}};
const $=id=>document.getElementById(id);let selected='monitoring',result=null,requestId=0;const palette=['#4dd7c9','#ffbe72','#8baaff','#d98df3'];

// Presentation only. Keep API field values, measurements and exported JSON intact.
const languages=['en','fr','vi','nl'];
const preference='kpt-lab-language';
const requested=new URL(location.href).searchParams.get('lang');
let saved;
try { saved=localStorage.getItem(preference); } catch {}
let language=[requested,saved,'en'].find(key=>languages.includes(key));
const messages={
  "Language": ["Langue","Ngôn ngữ","Taal"],
  "Engineering workbench": ["Atelier d’ingénierie","Bàn thực hành kỹ thuật","Technische werkbank"],
  "Case explorer": ["Explorer les cas","Khám phá tình huống","Cases verkennen"],
  "XAI by design · HCLM": ["XAI dès la conception · HCLM","Thiết kế tích hợp XAI · HCLM","XAI vanaf het ontwerp · HCLM"],
  "LABORATORIES": ["TRAVAUX PRATIQUES","BÀI THỰC HÀNH","PRACTICA"],
  "COMPANION BOOK": ["OUVRAGE ASSOCIÉ","SÁCH ĐI KÈM","BIJBEHOREND BOEK"],
  "DEFENSIVE ENGINEERING / INTERACTIVE LAB": ["INGÉNIERIE DÉFENSIVE / ATELIER INTERACTIF","KỸ THUẬT PHÒNG VỆ / THỰC HÀNH TƯƠNG TÁC","DEFENSIEVE TECHNIEK / INTERACTIEF PRACTICUM"],
  "Local simulation": ["Simulation locale","Mô phỏng cục bộ","Lokale simulatie"],
  "Experiment settings": ["Paramètres de l’expérience","Thiết lập thí nghiệm","Experimentinstellingen"],
  "Reset": ["Réinitialiser","Đặt lại","Herstellen"],
  "Run experiment": ["Lancer l’expérience","Chạy thí nghiệm","Experiment starten"],
  "Export JSON": ["Exporter en JSON","Xuất JSON","JSON exporteren"],
  "GUIDED EXERCISE": ["EXERCICE GUIDÉ","BÀI TẬP CÓ HƯỚNG DẪN","BEGELEIDE OEFENING"],
  "Experiment output": ["Résultat de l’expérience","Kết quả thí nghiệm","Experimentuitvoer"],
  "Experiment result chart": ["Graphique des résultats","Biểu đồ kết quả thí nghiệm","Grafiek van de resultaten"],
  "Results and evidence": ["Résultats et éléments probants","Kết quả và bằng chứng","Resultaten en onderbouwing"],
  "Ready": ["Prêt","Sẵn sàng","Gereed"],
  "Computing…": ["Calcul en cours…","Đang tính…","Berekenen…"],
  "Run complete": ["Calcul terminé","Đã chạy xong","Voltooid"],
  "Experiment could not run. Check the settings.": ["Échec de l’expérience. Vérifiez les paramètres.","Không chạy được thí nghiệm. Kiểm tra thiết lập.","Het experiment is mislukt. Controleer de instellingen."],
  "The local simulator is unavailable. Check the connection to the Python service.": ["Simulateur local indisponible. Vérifiez la connexion au service Python.","Mô phỏng cục bộ không khả dụng. Kiểm tra kết nối tới dịch vụ Python.","Lokale simulator niet bereikbaar. Controleer de verbinding met de Python-service."],
  "Explore and compare": ["Explorer et comparer","Khám phá và so sánh","Verkennen en vergelijken"],
  "Computed from the selected parameters": ["Calculé à partir des paramètres choisis","Tính từ các tham số đã chọn","Berekend met de gekozen parameters"],
  "Yes": ["Oui","Có","Ja"],
  "No": ["Non","Không","Nee"],
  "Sequential monitoring": ["Surveillance séquentielle","Giám sát tuần tự","Sequentiële bewaking"],
  "Sequential anomaly monitoring": ["Surveillance séquentielle des anomalies","Giám sát bất thường tuần tự","Sequentiële bewaking van afwijkingen"],
  "Calibrate the alarm rate over complete observation episodes.": ["Étalonnez le taux d’alarme sur des périodes d’observation complètes.","Hiệu chỉnh tỷ lệ cảnh báo trên toàn bộ từng đợt quan sát.","Kalibreer het alarmpercentage voor volledige observatieperioden."],
  "Compare EWMA, CUSUM, Shewhart and Fusion under a nominal population and a shifted population.": ["Comparez EWMA, CUSUM, Shewhart et Fusion sur une population de référence puis sur une population décalée.","So sánh EWMA, CUSUM, Shewhart và Fusion trên quần thể chuẩn và quần thể có dịch chuyển.","Vergelijk EWMA, CUSUM, Shewhart en Fusion voor een referentiepopulatie en een verschoven populatie."],
  "Explain the distinction between episode false alarms and probability of attack.": ["Distinguez le taux de fausses alarmes par période de la probabilité d’une attaque.","Phân biệt báo động giả theo đợt với xác suất bị tấn công.","Leg het verschil uit tussen valse alarmen per periode en de kans op een aanval."],
  "Scenario": ["Scénario","Kịch bản","Scenario"],
  "Abrupt mean": ["Saut de moyenne","Trung bình đổi đột ngột","Abrupte verandering van het gemiddelde"],
  "Nominal": ["Référence","Danh định","Nominaal"],
  "Gradual mean": ["Dérive de moyenne","Trung bình đổi dần","Geleidelijke verandering van het gemiddelde"],
  "Scale change": ["Changement d’échelle","Đổi thang đo","Schaalverandering"],
  "Dependence stress": ["Dépendance accrue","Kiểm thử phụ thuộc","Afhankelijkheidsstress"],
  "Tail stress": ["Test des valeurs extrêmes","Kiểm thử đuôi phân phối","Stresstest staartgedrag"],
  "Chart": ["Carte de contrôle","Biểu đồ kiểm soát","Regelkaart"],
  "Target episode error": ["Erreur cible par période","Sai số mục tiêu mỗi đợt","Doelfout per periode"],
  "Score trajectory and calibrated threshold": ["Évolution du score et seuil étalonné","Diễn biến điểm và ngưỡng đã hiệu chỉnh","Scoreverloop en gekalibreerde drempel"],
  "Nominal episode alarm": ["Alarme par période de référence","Cảnh báo mỗi đợt danh định","Alarm per referentieperiode"],
  "Scenario alarm": ["Alarme du scénario","Cảnh báo theo kịch bản","Scenarioalarm"],
  "Threshold": ["Seuil","Ngưỡng","Drempel"],
  "Test episodes": ["Périodes de test","Đợt kiểm thử","Testperioden"],
  "Calibrated limit": ["Limite étalonnée","Giới hạn đã hiệu chỉnh","Gekalibreerde grens"],
  "Observation": ["Observation","Quan sát","Waarneming"],
  "Score": ["Score","Điểm","Score"],
  "method": ["méthode","phương pháp","methode"],
  "nominal alarm": ["alarme de référence","cảnh báo danh định","referentiealarm"],
  "scenario alarm": ["alarme du scénario","cảnh báo kịch bản","scenarioalarm"],
  "post change detection": ["détection après changement","phát hiện sau thay đổi","detectie na verandering"],
  "Episode-level threshold uses independent nominal calibration. An alarm is evidence of a deviation, not an attribution of cause.": ["Le seuil par période est étalonné sur des données de référence indépendantes. Une alarme signale un écart sans en établir la cause.","Ngưỡng theo đợt được hiệu chỉnh trên dữ liệu danh định độc lập. Cảnh báo cho thấy có sai lệch nhưng không xác định nguyên nhân.","De drempel per periode is gekalibreerd op onafhankelijke referentiegegevens. Een alarm wijst op een afwijking zonder de oorzaak vast te stellen."],
  "Industrial cold chain": ["Chaîne du froid industrielle","Chuỗi lạnh công nghiệp","Industriële koudeketen"],
  "Industrial cold-chain safety": ["Sécurité de la chaîne du froid industrielle","An toàn chuỗi lạnh công nghiệp","Veiligheid in de industriële koudeketen"],
  "Examine how observation and response delays affect a simulated thermal deadline.": ["Étudiez l’effet des délais d’observation et de réponse sur une échéance thermique simulée.","Xem độ trễ quan sát và phản ứng ảnh hưởng thế nào đến thời hạn nhiệt trong mô phỏng.","Onderzoek hoe observatie- en reactievertragingen een gesimuleerde thermische deadline beïnvloeden."],
  "Vary the review delay and sampling interval until the engineering limit is exceeded.": ["Modifiez le délai d’examen et l’intervalle d’échantillonnage jusqu’au dépassement de la limite technique.","Điều chỉnh độ trễ xét duyệt và khoảng lấy mẫu đến khi vượt giới hạn kỹ thuật.","Varieer de beoordelingstijd en het meetinterval tot de technische grens wordt overschreden."],
  "Distinguish a conservative timing bound from a sampled trajectory.": ["Distinguez une borne de temps prudente d’une trajectoire échantillonnée.","Phân biệt cận thời gian bảo thủ với quỹ đạo lấy mẫu.","Onderscheid een voorzichtige tijdsgrens van een bemonsterd verloop."],
  "Warming constant (min)": ["Constante de réchauffement (min)","Hằng số nóng lên (phút)","Opwarmconstante (min)"],
  "Sample interval (min)": ["Intervalle de mesure (min)","Khoảng lấy mẫu (phút)","Meetinterval (min)"],
  "Review delay (min)": ["Délai d’examen (min)","Trễ xét duyệt (phút)","Beoordelingstijd (min)"],
  "Temperature under three response policies": ["Température selon trois stratégies de réponse","Nhiệt độ theo ba chính sách phản ứng","Temperatuur bij drie reactiestrategieën"],
  "Engineering deadline": ["Échéance technique","Thời hạn kỹ thuật","Technische deadline"],
  "Sampled alarm": ["Alarme à la mesure","Cảnh báo khi đo","Alarm bij meting"],
  "Reviewed restoration": ["Rétablissement après examen","Khôi phục sau xét duyệt","Herstel na beoordeling"],
  "Reviewed peak": ["Pic après examen","Đỉnh sau xét duyệt","Piek na beoordeling"],
  "No restoration": ["Sans rétablissement","Không khôi phục","Geen herstel"],
  "Local protective action": ["Protection locale","Bảo vệ tại chỗ","Lokale bescherming"],
  "Reviewed action": ["Action après examen","Hành động sau xét duyệt","Actie na beoordeling"],
  "Engineering limit": ["Limite technique","Giới hạn kỹ thuật","Technische grens"],
  "Minutes": ["Minutes","Phút","Minuten"],
  "Temperature (°C)": ["Température (°C)","Nhiệt độ (°C)","Temperatuur (°C)"],
  "policy": ["stratégie","chính sách","strategie"],
  "restoration min": ["rétablissement (min)","khôi phục (phút)","herstel (min)"],
  "peak c": ["pic (°C)","đỉnh (°C)","piek (°C)"],
  "conservative margin min": ["marge prudente (min)","biên bảo thủ (phút)","voorzichtige marge (min)"],
  "Constructed thermal model: the engineering limit is illustrative, not a food-safety recommendation. Compare observed sampled timing with the conservative margin.": ["La limite technique du modèle thermique est illustrative et ne constitue pas une consigne de sécurité alimentaire. Comparez le temps mesuré à la marge prudente.","Giới hạn kỹ thuật của mô hình nhiệt chỉ dùng minh họa, không phải khuyến nghị an toàn thực phẩm. So sánh thời điểm lấy mẫu quan sát được với biên bảo thủ.","De technische grens in dit thermische model is illustratief en geeft geen voedselveiligheidsadvies. Vergelijk het gemeten tijdstip met de voorzichtige marge."],
  "Execution governance": ["Gouvernance de l’exécution","Quản trị thực thi","Uitvoeringsbeheer"],
  "Governed execution and authorization": ["Exécution encadrée et autorisation","Thực thi có kiểm soát và cấp quyền","Beheerste uitvoering en autorisatie"],
  "Evaluate the exact request, approval, evidence and local execution boundary.": ["Examinez la demande exacte, son approbation, les preuves et les limites de l’exécution locale.","Đánh giá yêu cầu cụ thể, phê duyệt, bằng chứng và giới hạn thực thi cục bộ.","Beoordeel het exacte verzoek, de goedkeuring, het bewijs en de grens van lokale uitvoering."],
  "Run a valid request, then test revoked authority, changed artifacts and duplicate execution.": ["Exécutez une demande valide, puis testez une révocation, une modification de l’artefact et une exécution en double.","Chạy yêu cầu hợp lệ, sau đó thử quyền đã thu hồi, hiện vật đã đổi và thực thi trùng.","Voer een geldig verzoek uit. Test daarna ingetrokken rechten, gewijzigde artefacten en dubbele uitvoering."],
  "Explain why a committed intention is not sufficient authority to execute.": ["Pourquoi une intention enregistrée ne suffit-elle pas pour autoriser l’exécution ?","Giải thích vì sao ý định đã ghi nhận chưa đủ để cho phép thực thi.","Leg uit waarom een vastgelegde intentie onvoldoende uitvoeringsbevoegdheid geeft."],
  "Request scenario": ["Scénario de demande","Kịch bản yêu cầu","Verzoekscenario"],
  "Valid request": ["Demande valide","Yêu cầu hợp lệ","Geldig verzoek"],
  "Expired approval": ["Approbation expirée","Phê duyệt hết hạn","Verlopen goedkeuring"],
  "Changed artifact": ["Artefact modifié","Hiện vật đã đổi","Gewijzigd artefact"],
  "Revoked policy": ["Politique révoquée","Chính sách bị thu hồi","Ingetrokken beleid"],
  "Stale observation": ["Observation périmée","Quan sát quá cũ","Verouderde waarneming"],
  "Duplicate execution": ["Exécution en double","Thực thi trùng","Dubbele uitvoering"],
  "Execution decision trace": ["Trace de la décision d’exécution","Vết quyết định thực thi","Spoor van het uitvoeringsbesluit"],
  "Approval": ["Approbation","Phê duyệt","Goedkeuring"],
  "Issued for exact request": ["Accordée pour cette demande précise","Cấp cho đúng yêu cầu","Verleend voor dit exacte verzoek"],
  "Reference monitor": ["Moniteur de référence","Bộ giám sát tham chiếu","Referentiemonitor"],
  "Intent committed": ["Intention enregistrée","Đã ghi ý định","Intentie vastgelegd"],
  "Execution recheck": ["Nouvelle vérification","Kiểm tra lại khi thực thi","Hercontrole bij uitvoering"],
  "Retry": ["Nouvelle tentative","Thử lại","Nieuwe poging"],
  "Reason": ["Motif","Lý do","Reden"],
  "Decision": ["Décision","Quyết định","Besluit"],
  "Physical effects (sim.)": ["Effets physiques simulés","Tác động vật lý mô phỏng","Fysieke effecten (sim.)"],
  "Approved identity": ["Identité approuvée","Danh tính được duyệt","Goedgekeurde identiteit"],
  "Policy boundary": ["Périmètre de la politique","Phạm vi chính sách","Beleidsgrens"],
  "stage": ["étape","giai đoạn","stap"],
  "outcome": ["résultat","kết quả","uitkomst"],
  "LOCAL": ["LOCAL","CỤC BỘ","LOKAAL"],
  "denied": ["refusé","từ chối","geweigerd"],
  "executed": ["exécuté","đã thực thi","uitgevoerd"],
  "committed": ["enregistré","đã ghi","vastgelegd"],
  "cancelled": ["annulé","đã hủy","geannuleerd"],
  "applied": ["appliqué","đã áp dụng","toegepast"],
  "duplicate": ["doublon","trùng lặp","duplicaat"],
  "The Python reference monitor authenticates a fixture grant, binds exact request and artifact, commits a durable intent, and rechecks authority before an inert SQLite update. No device is connected.": ["Le moniteur Python authentifie une autorisation de test, lie la demande à l’artefact, enregistre durablement l’intention et revérifie les droits avant une mise à jour SQLite sans effet externe. Aucun appareil n’est connecté.","Bộ giám sát Python xác thực quyền thử nghiệm, liên kết đúng yêu cầu với hiện vật, ghi bền vững ý định và kiểm tra lại quyền trước khi cập nhật SQLite mô phỏng. Không kết nối thiết bị.","De Python-referentiemonitor verifieert testrechten, koppelt verzoek en artefact exact, legt een intentie blijvend vast en controleert de bevoegdheid opnieuw vóór een SQLite-update zonder extern effect. Er is geen apparaat verbonden."],
  "Learned anomaly evidence": ["Anomalies détectées par apprentissage","Bằng chứng bất thường từ học máy","Afwijkingen via machinaal leren"],
  "Train an Isolation Forest using normal observations only.": ["Entraînez une forêt d’isolation sur les seules observations normales.","Huấn luyện Isolation Forest chỉ với các quan sát bình thường.","Train een Isolation Forest met alleen normale waarnemingen."],
  "Adjust the shift magnitude and target false positive rate; inspect the confusion matrix.": ["Réglez l’amplitude du décalage et le taux cible de faux positifs, puis examinez la matrice de confusion.","Chỉnh độ lớn dịch chuyển và tỷ lệ dương tính giả mục tiêu, rồi xem ma trận nhầm lẫn.","Pas de verschuiving en het beoogde percentage valse positieven aan. Bekijk de verwarringsmatrix."],
  "Separate calibration, test evaluation and explanation of a deviation.": ["Distinguez étalonnage, évaluation sur le jeu de test et explication d’un écart.","Phân biệt hiệu chỉnh, đánh giá trên tập kiểm thử và giải thích sai lệch.","Onderscheid kalibratie, evaluatie op testdata en verklaring van een afwijking."],
  "Shift magnitude": ["Amplitude du décalage","Độ lớn dịch chuyển","Grootte van de verschuiving"],
  "Target error": ["Erreur cible","Sai số mục tiêu","Doelfout"],
  "Held-out scores and decision threshold": ["Scores sur données réservées et seuil de décision","Điểm trên tập giữ riêng và ngưỡng quyết định","Scores op aparte testdata en beslisdrempel"],
  "Precision": ["Précision","Độ chuẩn xác","Precisie"],
  "Recall": ["Rappel","Độ nhạy","Sensitiviteit"],
  "False positive rate": ["Taux de faux positifs","Tỷ lệ dương tính giả","Percentage valse positieven"],
  "Average precision": ["Précision moyenne","Độ chuẩn xác trung bình","Gemiddelde precisie"],
  "Isolation Forest score": ["Score de la forêt d’isolation","Điểm Isolation Forest","Isolation Forest-score"],
  "Independent test observation": ["Observation de test indépendante","Quan sát kiểm thử độc lập","Onafhankelijke testwaarneming"],
  "Anomaly score": ["Score d’anomalie","Điểm bất thường","Afwijkingsscore"],
  "class": ["classe","lớp","klasse"],
  "accepted": ["accepté","được chấp nhận","geaccepteerd"],
  "flagged": ["signalé","bị gắn cờ","gemarkeerd"],
  "Normal": ["Normal","Bình thường","Normaal"],
  "Shifted": ["Décalé","Dịch chuyển","Verschoven"],
  "Fresh synthetic experiment: normal-only fitting and separate calibration. The score is not a probability of malicious activity. Labeled shifted observations are used only for evaluation.": ["Expérience simulée avec ajustement sur les données normales et étalonnage séparé. Le score n’exprime pas une probabilité d’activité malveillante. Les observations décalées étiquetées servent uniquement à l’évaluation.","Thí nghiệm mô phỏng mới chỉ khớp trên dữ liệu bình thường và hiệu chỉnh riêng. Điểm không phải xác suất hoạt động độc hại. Quan sát dịch chuyển có nhãn chỉ dùng để đánh giá.","Nieuwe simulatie met training op normale gegevens en aparte kalibratie. De score is geen kans op kwaadwillige activiteit. Gelabelde verschoven waarnemingen dienen alleen voor evaluatie."],
  "Fleet recovery": ["Rétablissement du parc","Khôi phục hệ thống cơ sở","Herstel van het netwerk"],
  "Qualified fleet recovery": ["Rétablissement du parc sous conditions","Khôi phục hệ thống cơ sở có điều kiện","Herstel van locaties onder voorwaarden"],
  "Balance site availability, remote exposure and limited supervision.": ["Conciliez disponibilité des sites, exposition à distance et supervision limitée.","Cân bằng độ sẵn sàng của cơ sở, mức phơi nhiễm từ xa và giám sát hữu hạn.","Weeg beschikbaarheid, blootstelling op afstand en beperkt toezicht tegen elkaar af."],
  "Compare immediate, blanket and staged recovery with different staffing and gateway delays.": ["Comparez reprise immédiate, généralisée et progressive selon les effectifs et les délais de passerelle.","So sánh khôi phục tức thì, đồng loạt và theo giai đoạn với nhân lực và độ trễ cổng khác nhau.","Vergelijk direct, algemeen en gefaseerd herstel met verschillende bezetting en gatewayvertragingen."],
  "Quantify service continuity without granting unqualified remote authority.": ["Mesurez la continuité de service sans accorder de droits à distance sans qualification.","Định lượng tính liên tục dịch vụ mà không cấp quyền từ xa khi chưa đủ điều kiện.","Meet de continuïteit van de dienstverlening zonder ongekwalificeerde toegang op afstand te verlenen."],
  "Local supervisors": ["Superviseurs locaux","Giám sát viên tại chỗ","Lokale toezichthouders"],
  "Gateway delay (min)": ["Délai de passerelle (min)","Độ trễ cổng (phút)","Gatewayvertraging (min)"],
  "Cumulative sites restored": ["Cumul des sites rétablis","Số cơ sở khôi phục tích lũy","Cumulatief herstelde locaties"],
  "Sites": ["Sites","Cơ sở","Locaties"],
  "Supervisors": ["Superviseurs","Giám sát viên","Toezichthouders"],
  "Staged availability": ["Disponibilité progressive","Độ sẵn sàng theo giai đoạn","Gefaseerde beschikbaarheid"],
  "Unqualified remote time": ["Temps à distance non qualifié","Thời gian từ xa chưa đủ điều kiện","Ongekwalificeerde tijd op afstand"],
  "Sites restored": ["Sites rétablis","Cơ sở đã khôi phục","Herstelde locaties"],
  "Immediate": ["Immédiate","Tức thì","Direct"],
  "Blanket": ["Généralisée","Đồng loạt","Algemeen"],
  "Staged": ["Progressive","Theo giai đoạn","Gefaseerd"],
  "availability fraction": ["taux de disponibilité","tỷ lệ sẵn sàng","beschikbaarheidsfractie"],
  "unqualified remote site min": ["temps à distance non qualifié (site-min)","từ xa chưa đủ điều kiện (cơ sở-phút)","ongekwalificeerd op afstand (locatie-min)"],
  "Synthetic twelve-site fleet. Compare availability with exposure to unqualified remote operation and limited local supervision; these inputs do not describe an actual incident.": ["Parc simulé de douze sites. Comparez la disponibilité à l’exposition au pilotage à distance sans qualification et à la supervision locale limitée. Ces données ne décrivent aucun incident réel.","Mô phỏng mười hai cơ sở. So sánh độ sẵn sàng với mức phơi nhiễm do vận hành từ xa chưa đủ điều kiện và giám sát tại chỗ hạn chế. Dữ liệu không mô tả sự cố thật.","Gesimuleerd netwerk van twaalf locaties. Vergelijk beschikbaarheid met blootstelling aan ongekwalificeerd beheer op afstand en beperkt lokaal toezicht. Deze gegevens beschrijven geen werkelijk incident."]
};
const lowerNames=new Map(Object.keys(messages).map(key=>[key.toLowerCase(),key]));
function t(value){
  if(language==='en' || typeof value!=='string')return value;
  const i=languages.indexOf(language)-1;
  const key=Object.hasOwn(messages,value)?value:lowerNames.get(value.toLowerCase());
  if(key)return messages[key][i];
  if(/^[\d.]+ site-min$/.test(value))return value.replace('site-min',['site-min','cơ sở-phút','locatie-min'][i]);
  if(language==='vi' && /^[\d.]+ min$/.test(value))return value.replace(' min',' phút');
  return value;
}
const fixed=[...document.querySelectorAll('[data-ui]')].map(node=>[node,node.textContent]);
let statusMessage='Ready';
function statusText(message){
  statusMessage=message;
  $('status').textContent=t(message);
}
function localizeLab(lab){
  $('title').textContent=t(lab.title);
  $('intro').textContent=t(lab.intro);
  $('exerciseTitle').textContent=t('Explore and compare');
  $('exercise').textContent=t(lab.exercise);
  $('objective').textContent=t(lab.objective);
  $('chartTitle').textContent=t(lab.chart);
  $('chartHint').textContent=t('Computed from the selected parameters');
}
function applyLanguage(){
  document.documentElement.lang=language;
  $('language').value=language;
  $('chart').setAttribute('aria-label',t('Experiment result chart'));
  document.querySelector('.explore').href='cases.html?lang='+language;
  for(const [node,original] of fixed)node.textContent=t(original);
  for(const button of $('nav').children)button.lastChild.textContent=t(labs[button.dataset.key].name);
  const lab=labs[selected];
  localizeLab(lab);
  for(const [name,label] of lab.fields){
    const control=$('controls').elements.namedItem(name);
    if(!control)continue;
    control.parentNode.firstChild.data=t(label);
    if(control.options)for(const option of control.options)option.textContent=t(option.value);
  }
  statusText(statusMessage);
  if(result && result.lab===selected)render(result);
}
$('language').addEventListener('change',event=>{
  language=event.target.value;
  try { localStorage.setItem(preference,language); } catch {}
  try {
    const url=new URL(location.href);
    url.searchParams.set('lang',language);
    history.replaceState(history.state,'',url);
  } catch {}
  applyLanguage();
});

function el(tag,txt){let e=document.createElement(tag);if(txt!==undefined)e.textContent=t(txt);return e}
function showLab(key){selected=key;let lab=labs[key];localizeLab(lab);$('controls').replaceChildren();for(const f of lab.fields){let [name,label,value,min,max,step]=f;let l=el('label',label),c;if(Array.isArray(value)){c=el('select');for(const opt of value){let o=el('option',opt);o.value=opt;c.append(o)}}else{c=el('input');Object.assign(c,{type:'number',value,min,max,step,required:true})}c.name=name;l.append(c);$('controls').append(l)}for(const b of $('nav').children)b.classList.toggle('active',b.dataset.key===key);run()}
for(const [i,[key,lab]] of Object.entries(labs).entries()){let b=el('button');b.dataset.key=key;b.append(el('span',String(i+1).padStart(2,'0')),el('span',lab.name));b.firstChild.className='num';b.addEventListener('click',()=>showLab(key));$('nav').append(b)}
function format(v){if(v===null)return '—';if(typeof v==='number')return Number.isInteger(v)?String(v):v.toFixed(3);if(typeof v==='boolean')return v?'Yes':'No';return String(v)}
function render(r){$('metrics').replaceChildren();for(const [k,v] of r.metrics){let m=el('div');m.className='metric';m.append(el('small',k),el('strong',v));$('metrics').append(m)}let table=$('table');table.replaceChildren();if(r.table.length){let keys=Object.keys(r.table[0]);let head=el('thead'),tr=el('tr');for(const k of keys)tr.append(el('th',k.replaceAll('_',' ')));head.append(tr);table.append(head);let body=el('tbody');for(const row of r.table){let tr=el('tr');for(const k of keys)tr.append(el('td',format(row[k])));body.append(tr)}table.append(body)}$('note').textContent=t(r.note);$('graph').hidden=!r.chart;$('decision').hidden=!!r.chart;$('legend').replaceChildren();if(r.chart){for(const [i,s] of r.chart.series.entries()){let label=el('span');let dot=el('i');dot.style.background=palette[i%palette.length];label.append(dot,document.createTextNode(t(s.name)));$('legend').append(label)}draw(r.chart)}else{let steps=el('div');steps.className='steps';r.table.forEach(row=>{let s=el('div');s.className='step';s.append(el('small',row.stage),el('b',row.outcome));steps.append(s)});$('decision').replaceChildren(steps)}}
function draw(chart){const c=$('chart'),rect=c.getBoundingClientRect(),dpr=window.devicePixelRatio||1;const w=Math.max(300,rect.width),h=rect.height||258;c.width=w*dpr;c.height=h*dpr;const ctx=c.getContext('2d');ctx.scale(dpr,dpr);const p={l:54,r:16,t:11,b:36},pw=w-p.l-p.r,ph=h-p.t-p.b;let nums=chart.series.flatMap(s=>s.values),mn=Math.min(0,...nums),mx=Math.max(...nums);if(mx===mn)mx=mn+1;mx+=(mx-mn)*.06;const xmin=chart.x[0],xmax=chart.x.at(-1),X=x=>p.l+(x-xmin)/(xmax-xmin||1)*pw,Y=y=>p.t+(mx-y)/(mx-mn)*ph;ctx.font='11px system-ui';ctx.textBaseline='middle';for(let i=0;i<=5;i++){let y=mn+(mx-mn)*i/5;ctx.strokeStyle='#263b4e';ctx.beginPath();ctx.moveTo(p.l,Y(y));ctx.lineTo(w-p.r,Y(y));ctx.stroke();ctx.fillStyle='#92a8bd';ctx.textAlign='right';ctx.fillText(y.toFixed(mx<2?2:1),p.l-8,Y(y))}for(let i=0;i<=6;i++){let x=xmin+(xmax-xmin)*i/6;ctx.fillStyle='#92a8bd';ctx.textAlign='center';ctx.fillText(x.toFixed(xmax<30?1:0),X(x),h-24)}ctx.fillText(t(chart.xLabel),p.l+pw/2,h-7);ctx.save();ctx.translate(10,p.t+ph/2);ctx.rotate(-Math.PI/2);ctx.fillText(t(chart.yLabel),0,0);ctx.restore();for(const [i,s] of chart.series.entries()){ctx.strokeStyle=palette[i%palette.length];ctx.lineWidth=1.8;ctx.setLineDash(/limit/i.test(s.name)?[6,5]:[]);ctx.beginPath();s.values.forEach((v,j)=>j?ctx.lineTo(X(chart.x[j]),Y(v)):ctx.moveTo(X(chart.x[j]),Y(v)));ctx.stroke();ctx.setLineDash([])}}
async function run(){if(!$('controls').reportValidity())return;const id=++requestId;$('run').disabled=true;$('export').disabled=true;statusText('Computing…');try{const p=new URLSearchParams(new FormData($('controls')));const response=await fetch('/api/'+selected+'?'+p);if(!response.ok)throw Error('Experiment could not run. Check the settings.');const data=await response.json();if(id!==requestId)return;result={lab:selected,parameters:Object.fromEntries(p),...data};render(result);statusText('Run complete');$('export').disabled=false}catch(e){if(id===requestId){statusText(e instanceof TypeError?'The local simulator is unavailable. Check the connection to the Python service.':e.message);result=null}}finally{if(id===requestId)$('run').disabled=false}}
$('run').addEventListener('click',run);$('reset').addEventListener('click',()=>showLab(selected));$('controls').addEventListener('submit',e=>{e.preventDefault();run()});$('export').addEventListener('click',()=>{if(!result)return;let a=el('a');let url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));a.href=url;a.download='cyberlab-'+selected+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),500)});window.addEventListener('resize',()=>{if(result?.chart)draw(result.chart)});applyLanguage();showLab(Object.keys(labs).includes(location.hash.slice(1))?location.hash.slice(1):'monitoring');

