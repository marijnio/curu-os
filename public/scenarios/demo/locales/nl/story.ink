VAR player_name = "Analist"
VAR posture = "undecided"
VAR listened_to_intro = false

-> intro

=== intro ===
# CHANNEL: chat
# SENDER: system_guide
Goedemorgen, {player_name}. Terminal 04B heeft zojuist je werkplek gesynchroniseerd.
Ik heb hieronder een kort spraakbericht achtergelaten voordat Elena je aanschiet voor de stand-up van half tien.
# VOICE_NOTE: media/welcome_briefing.mp3 \| duration: 0:11 \| transcript: Goedemorgen, welkom bij Meridian Archief. Voordat Elena je meeneemt in de stand-up van half tien, kijk even in je Berichten naar de dagbriefing en controleer de meldingen van vannacht. Tot zo.
Luister het even af wanneer je zover bent, of geef een seintje als alles goed op je scherm staat.

+ [Net afgeluisterd — helemaal duidelijk.]
    ~ listened_to_intro = true
    -> send_briefing
+ [Alles is netjes binnengekomen. Wat staat er als eerste op de planning?]
    -> send_briefing

=== send_briefing ===
# CHANNEL: chat
# SENDER: system_guide
# ADVANCE_TIME: 4
# ATTACHMENT: docs/day1_briefing.md
# FILE_UNLOCK: media/sector_badge.png
Top. Ik stuur nu je dagbriefing door, plus het pas-schema van Kluis 4 naar je map Afbeeldingen.
Open `Dag1_Briefing.md` via de kaart hierboven (of in Bestanden) zodat ik je inwerkstap kan afvinken. # EVENT_HOOK: on_file_open:docs/day1_briefing.md => after_briefing_opened
-> DONE

=== after_briefing_opened ===
# CHANNEL: chat
# SENDER: system_guide
# ADVANCE_TIME: 7
Mooi — ik zie dat je de briefing hebt geopend. Viel die notitie over 02:14 bij Kluis 4 je ook op?
Elena heeft zojuist een e-mail gestuurd met het ruwe toegangslog als bijlage. Handig om allebei even te bekijken voordat je haar antwoordt.

# CHANNEL: email
# SENDER: elena_vance
# SUBJECT: Korte check voor de stand-up van 09:30
# ATTACHMENT: docs/access_log_extract.md
# FLAG_EMAIL
Goedemorgen {player_name},
Welkom bij Intake & Audit. Het is nog vroeg, maar de nachtwacht heeft rond 02:14 een korte toegang in Archiefkluis 4 gemarkeerd zonder gekoppeld onderhoudsticket.
Ik heb het ruwe toegangslog bijgevoegd. Kijk er even naar en laat me weten hoe je dit wilt vastleggen voor het overleg van 09:30.
— Elena

+ [Maak een formeel incidentrapport aan voor TEMP-19 en vraag een sleutelkast-audit aan.]
    ~ posture = "formal_audit"
    -> branch_formal
+ [Vraag Elena eerst onder vier ogen of iemand bij Operaties TEMP-19 dit weekend heeft geleend.]
    ~ posture = "quiet_check"
    -> branch_quiet
+ [Boek de melding af als een onschuldige testpassage zodat we de stand-up niet ophouden.]
    ~ posture = "dismissed"
    -> branch_dismiss

=== branch_formal ===
# CHANNEL: email
# SENDER: elena_vance
# SUBJECT: Re: Korte check voor de stand-up van 09:30
# ADVANCE_TIME: 8
Begrepen. Ik start nu een formele sleutelkast-audit — Beveiliging zal niet blij zijn met extra papierwerk voor de middag, maar dat ontbrekende cameravenster van 9 minuten kun je moeilijk negeren.
Ik zet je na de stand-up in de cc van de vervolgmail.

# CHANNEL: chat
# SENDER: system_guide
# ADVANCE_TIME: 2
Volgens het boekje. Je auditmarkering staat geregistreerd en Elena heeft Kluis 4 aangemeld voor fysieke inspectie.
Hiermee eindigt de Curu-OS-demodienst — bekijk gerust de overige bestanden of reset het scenario via het Startmenu.
-> END

=== branch_quiet ===
# CHANNEL: email
# SENDER: elena_vance
# SUBJECT: Re: Korte check voor de stand-up van 09:30
# ADVANCE_TIME: 8
Goed instinct om eerst even stil te informeren. Tussen ons: vrijdag moesten er twee passen opnieuw gecodeerd worden en het receptielogboek is de hele maand al slordig bijgehouden.
Laat mij eerst bij Facilitair navragen voordat we een volledige afdelingsaudit starten — houd het extract bij de hand voor 09:30.

# CHANNEL: chat
# SENDER: system_guide
# ADVANCE_TIME: 2
Afgewogen aanpak. Elena waardeert het dat je eerst overlegt voordat je escaleert, al blijft `TEMP-19` voorlopig onverklaard.
Hiermee eindigt de Curu-OS-demodienst — bekijk gerust de overige bestanden of reset het scenario via het Startmenu.
-> END

=== branch_dismiss ===
# CHANNEL: email
# SENDER: elena_vance
# SUBJECT: Re: Korte check voor de stand-up van 09:30
# ADVANCE_TIME: 8
Prima — ik noteer het als een ongeplande testpassage voor de samenvatting van 09:30. Maar als `TEMP-19` vannacht opnieuw opduikt, gaat Beveiliging vragen wie de lijst vanochtend heeft afgetekend.

# CHANNEL: chat
# SENDER: system_guide
# ADVANCE_TIME: 2
Log voorlopig vrijgegeven — al kan het wegboeken van een leenpas naast een cameraherstart later nog een staartje krijgen.
Hiermee eindigt de Curu-OS-demodienst — bekijk gerust de overige bestanden of reset het scenario via het Startmenu.
-> END
