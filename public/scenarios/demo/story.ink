VAR player_name = "Analyst"
VAR posture = "undecided"
VAR listened_to_intro = false

-> intro

=== intro ===
# CHANNEL: chat
# SENDER: system_guide
Good morning, {player_name}. Terminal 04B just finished syncing your desk workspace. # ID: intro_01
I left a quick voice briefing below before Elena pings you for the 9:30 standup. # ID: intro_02
# VOICE_NOTE: media/welcome_briefing.mp3
Take a listen whenever you're ready, or let me know if everything looks good on your screen. # ID: intro_03

+ [Just finished listening — all set. # ID: intro_c1]
    ~ listened_to_intro = true
    -> send_briefing
+ [Everything synced cleanly. What's on deck first? # ID: intro_c2]
    -> send_briefing

=== send_briefing ===
# CHANNEL: chat
# SENDER: system_guide
# ADVANCE_TIME: 4
# ATTACHMENT: docs/day1_briefing.md
# FILE_UNLOCK: media/sector_badge.png
Great. I'm sending over your Day 1 shift briefing now, plus the Vault 4 credential schematic into your Images folder. # ID: send_briefing_01
Open Day1_Briefing.md from the card above (or in File Explorer) so I can mark your onboarding step complete. # EVENT_HOOK: on_file_open:docs/day1_briefing.md => after_briefing_opened # ID: send_briefing_02
-> DONE

=== after_briefing_opened ===
# CHANNEL: chat
# SENDER: system_guide
# ADVANCE_TIME: 7
Nice — I see you opened the briefing. Notice that 02:14 AM note on Vault 4? # ID: after_briefing_01
Elena just dropped a message in your Mail inbox with the raw door extract attached. Might want to check both before replying to her. # ID: after_briefing_02

# CHANNEL: email
# SENDER: elena_vance
# SUBJECT: Quick check-in before the 9:30 sync
# ATTACHMENT: docs/access_log_extract.md
# FLAG_EMAIL
Morning {player_name}, # ID: after_briefing_email_01
Welcome to Intake & Audit. I know it's barely past nine, but the overnight controller flagged a brief entry in Archive Vault 4 around 02:14 AM with no maintenance ticket attached. # ID: after_briefing_email_02
I've attached the raw access extract. Take a look when you have a minute and let me know how you want to log this before the 9:30 floor sync. # ID: after_briefing_email_03
— Elena # ID: after_briefing_email_04

+ [Log a formal discrepancy report for TEMP-19 and request a lockbox audit. # ID: after_briefing_c1]
    ~ posture = "formal_audit"
    -> branch_formal
+ [Ask Elena privately if anyone in Operations borrowed TEMP-19 over the weekend. # ID: after_briefing_c2]
    ~ posture = "quiet_check"
    -> branch_quiet
+ [Sign off on the log as a harmless test swipe so we don't stall the 9:30 sync. # ID: after_briefing_c3]
    ~ posture = "dismissed"
    -> branch_dismiss

=== branch_formal ===
# CHANNEL: email
# SENDER: elena_vance
# SUBJECT: Re: Quick check-in before the 9:30 sync
# ADVANCE_TIME: 8
Understood. Filing a formal lockbox audit now — Security won't love the extra paperwork before noon, but the missing 9-minute camera window makes it hard to ignore. # ID: branch_formal_email_01
I'll put you on the follow-up thread after standup. # ID: branch_formal_email_02

# CHANNEL: chat
# SENDER: system_guide
# ADVANCE_TIME: 2
By-the-book call. Your audit flag is logged, and Elena marked Vault 4 for physical inspection. # ID: branch_formal_chat_01
That wraps up the DossierOS demo shift — feel free to inspect any remaining files or reset the scenario from the Start Menu. # ID: branch_formal_chat_02
-> END

=== branch_quiet ===
# CHANNEL: email
# SENDER: elena_vance
# SUBJECT: Re: Quick check-in before the 9:30 sync
# ADVANCE_TIME: 8
Good instinct checking quietly first. Between us, two badges were supposed to be re-keyed on Friday and the front desk log has been sloppy all month. # ID: branch_quiet_email_01
Let me check with Facilities before we trigger a full floor audit — keep the extract open on your desk for 9:30. # ID: branch_quiet_email_02

# CHANNEL: chat
# SENDER: system_guide
# ADVANCE_TIME: 2
Measured approach. Elena appreciates the heads-up before escalating, though `TEMP-19` is still unaccounted for. # ID: branch_quiet_chat_01
That wraps up the DossierOS demo shift — feel free to inspect any remaining files or reset the scenario from the Start Menu. # ID: branch_quiet_chat_02
-> END

=== branch_dismiss ===
# CHANNEL: email
# SENDER: elena_vance
# SUBJECT: Re: Quick check-in before the 9:30 sync
# ADVANCE_TIME: 8
Fair enough — I'll mark it as an unscheduled test swipe for the 9:30 summary. Still, if `TEMP-19` turns up again tonight, Security is going to ask who signed off on this morning's sheet. # ID: branch_dismiss_email_01

# CHANNEL: chat
# SENDER: system_guide
# ADVANCE_TIME: 2
Log cleared for now — though clearing a pool badge entry alongside a camera reboot might come back around later. # ID: branch_dismiss_chat_01
That wraps up the DossierOS demo shift — feel free to inspect any remaining files or reset the scenario from the Start Menu. # ID: branch_dismiss_chat_02
-> END
