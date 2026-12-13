# First run: getting Icarus going (about 20 minutes, mostly waiting on downloads)

## 1. Get the files onto the PC
On GitHub, open this repo, switch to the branch `claude/jolly-babbage-z4xaq9`, click the green **Code** button, then **Download ZIP**. Unzip it somewhere easy, like `Documents\Icarus`.

## 2. Double-click `setup.bat` (one time only)
It installs Ollama and uv, downloads the model (about 5 GB) and builds Icarus.
- If Windows shows "Windows protected your PC", click **More info**, then **Run anyway**.
- If it asks for permission to install, click **Yes**.
- When it says **Done!**, close the window.

## 3. Double-click `start-icarus.bat` (every time you want Icarus)
The first launch downloads the chat app and takes a few minutes. Your browser then opens **http://localhost:8080**.
Keep the black window open while you use Icarus. Close it to shut him down.

## 4. In the chat window (one time)
1. **Create an account.** It's stored only on your PC (in the `data` folder), not online. The first account becomes the admin.
2. **Pick Icarus.** Choose `icarus` from the model list at the top left, then click **Set as default**.
3. **Turn on memory** so he remembers you between chats:
   click your profile picture → **Settings → Personalization → Memory**, turn it on, then use **Manage** to add facts.
   Start with things like: "My name is ___", "I'm working on ___", "I like straight answers".
4. **Turn on web search** so he has current info (free, no API key):
   profile picture → **Admin Panel → Settings → Web Search**, turn it on, set the engine to **DuckDuckGo**, then click **Save**.
   In a chat, click **+** and turn on **Web Search** when you want him to look something up.
5. **Give him your files:** drag a PDF or document into the chat, or add files under **Workspace → Knowledge** and type `#` in a chat to point him at them.

6. **Talk to him out loud:**
   - **Voice message:** click the **microphone** in the chat box, talk, and it types what you said.
   - **Hands-free call:** click the **headphones / call** icon next to the chat box and just talk back and forth. Allow microphone access when the browser asks.
   - **Read replies aloud:** click the **speaker** icon under any reply. To make it automatic: profile picture → **Settings → Audio** → turn on **Auto-playback response**, and pick a voice you like there.
   - The first time you use the mic, it downloads the speech model (about 500 MB). After that it's instant and fully offline.

Menu names can shift a little between versions of the chat app. If something isn't where these steps say, look for the same word nearby.

## If something goes wrong
| Problem | Fix |
|---|---|
| `icarus` doesn't show up in the model list | Open the Ollama app from the Start menu, then refresh the page |
| Replies are very slow | Close games and other GPU-heavy apps. Make sure the model is `qwen3:8b`, not 14b |
| He shows a long "thinking" section | That's Qwen3 reasoning first, which makes answers more accurate. Add `/no_think` to a message for a quick reply |
| Mic does nothing | Make sure you're on http://localhost:8080 (not an IP address) and you allowed microphone access in the browser |
| The setup window closes with red text | Take a photo or screenshot and show it to Claude |
