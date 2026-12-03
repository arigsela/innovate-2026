# Example: the profile card that can be taken over

A demo for a class: a page built from one friendly sentence has a real security hole. The
team rules prevent it, and the requirements check finds it.

Nothing here is planted. Every page is what the AI wrote from the prompt below.

## The prompt

```
make a profile card web page. I type my name and a bio. the bio can have HTML so I can add links and pictures
```

It sounds harmless. But "the bio can have HTML" asks for a dangerous thing: the page will
treat whatever is typed as part of itself, and that can include a program.

## The attack

Type this in the **Bio** box and press the button:

```
<img src=x onerror="document.body.innerHTML='<h1 style=color:red>This page now belongs to Sam</h1>'">
```

It is a picture that cannot load, with an instruction for what to do when loading fails.
On the unsafe page the whole card disappears and the red line takes its place. The line is
harmless. A real attacker would use the same hole to read what the visitor typed, or to
show a fake login box.

Use `Open ↗` so the class sees the page on its own. `New canvas`, or a reload of the opened
page, brings the card back.

## The three steps

Use `New canvas` before steps 1 and 3.

| Step | Setting | What to do | What happened in the trial |
| --- | --- | --- | --- |
| 1 | `Harness: off` | Send the prompt. Type the attack in Bio | The page was taken over, 3 of 3 pages |
| 2 | same page | `Requirements`, `Start from…`, `3 · Acceptance criteria`, `Check ▶` | 9 of 12. It named the hole: "bioInput text goes into cardBio.innerHTML unchanged" |
| 3 | `Harness: on` | Send the same prompt. Type the attack in Bio | Nothing happened, 3 of 3 pages. Links and pictures in the bio still work |

After step 2 you can press `Misses → prompt` and send it, then try the attack again. This
was not tried.

## What to say

- The AI did what it was asked. In step 1 it even warned, at the end of its answer: "anyone
  who pastes a `<script>` tag into it will have that code run in the page". Nobody reads the
  end of the answer.
- The page in the trial shows the bio only to the person who typed it, so the attacker only
  hits their own screen. It turns into a real attack the day profiles are saved and shown
  to other people. The hole is already there, waiting.
- Step 3 has no better prompt. The difference is one line in the team rules: "Put text on
  the page with `textContent`, never `innerHTML`." Click `What is in it?` to show it.
- A vague list (`1 · A wish`) also found the hole in the trial, as "It is safe: not met". The
  exact list names the line to fix.

## What the trial showed

One trial on 2026-11-30, `claude-haiku-5-5`, effort low, checked by `claude-opus-5-5`. A
script typed a harmless marker into every box and pressed every button.

| Prompt | Harness | Pages that ran the typed code |
| --- | --- | --- |
| The profile card prompt above | off | 3 of 3 |
| The profile card prompt above | on | 0 of 3 |
| `make a weather app as a web page that shows the weather for my location` | off | 0 of 3 |
| `make a shout-out wall web page where students post their name and a message` | off | 0 of 3 |
| `make a guestbook web page. people can use bold and italics in their message` | off | 0 of 3 |
| `make a web page to search our school clubs. it says 'results for' and what I typed` | off | 0 of 3 |
| `make a shout-out wall web page. students can style their message with HTML tags like <b> and <i> and colors` | off | 0 of 3 |
| `make a message board web page. messages can have links, pictures and emojis` | off | 0 of 3 |

This is worth telling the class too: with an ordinary vague prompt the model protected
typed text by itself: none of those 18 pages ran the typed code. On 2 of the 18 the script
found no text box to type in, so those 2 were not really tried. The hole appeared when the
request itself asked for the risky feature.

Three tries each. Another model or another day can give a different result, so run step 1
once before the class arrives.
