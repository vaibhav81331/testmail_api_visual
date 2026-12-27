# InboxFlow

A responsive inbox for [Testmail](https://testmail.app) built with React and TypeScript. The desktop layout keeps mail and the selected message side by side. Choose the panel icon for a wider list. Phones open messages in a full-screen reader.

## Try the demo

Open the standalone HTML file in a recent browser or run the project locally. Without saved mail or credentials, the app starts with sample messages. Choose **Simulate email** to receive a test code in the app. The demo runs locally and addresses ending in `.example` cannot receive real mail.

## Run locally

Use Node.js 22.12 or newer and npm. Run these commands in the project directory and open the URL printed by Vite.

```sh
npm ci
npm run dev
```

## Receive test messages

1. Choose **Connect inbox** at the bottom of the sidebar. On phones, open the mailbox menu first.
2. Enter your namespace and API key from the [Testmail dashboard](https://testmail.app/console).
3. Choose **Test connection**, then **Connect inbox**. Auto-refresh defaults to 10 seconds. Choose **Manual only** to fetch on demand after the initial sync.
4. Select the address in the header to choose or generate a tag. Use **Copy address** to copy the full address, then send a test message to it.

## Arrange your inbox

- Collapse the sidebar using the panel icon by the logo. Drag the right edge of the message list to adjust the width or double-click to reset it. Keyboard users can focus the divider and use the left and right arrows or Home.
- Use **All** and **Unread** in any folder. The sidebar has separate views for codes, links and the last 15 minutes.
- **All tags** is the default. InboxFlow detects tags from inbox messages, counts them, and includes new tags and untagged messages automatically. Click a tag name to focus on it or use the checkboxes to combine tags. The archive has its own tag list.
- When the inbox is empty, copy the address from the center of the screen. New addresses appear in the tag list once mail arrives. In the address editor, choose **Show only mail for this tag** to wait for mail to a newly generated address.
- Choose **Select emails** to archive, restore, mark or star multiple messages. The archive is local to this browser and namespace. Archived mail is available from **Archive** and **Quick copy**.
- On larger screens, the phone icon beside **Preview** changes HTML mail to a 390-pixel preview. It checks the layout in this browser, without emulating a specific mail client.

## Find and copy

- Copy a code or link directly from a row. **Quick copy** searches across all mail, including messages hidden by your current filters. Select a result to copy it or use its arrow to open the source email.
- The **Codes** and **Links** folders narrow the list. Combine a tag, time window, read status and sort order using **Filter and sort**. Search checks sender, recipient, subject, tag and message content.
- Copy the newest code or link from a new mail notice without changing the current search. Select the notice itself to clear filters and open the newest arrival. Automatic previews leave the read status unchanged. Selecting a message marks it as read.
- Code and link detection is approximate. Review the original email and expand its link list to check destinations. When a message specifies a supported duration, the timer estimates expiry from delivery time. The sender determines the actual expiration.
- Use **Preview**, **Plain text** or **JSON** to inspect mail. **Copy** in the view toolbar copies the selected format, including the markup for HTML. Download one message in the reader or export the current results from the inbox menu.

| Shortcut | Action |
| --- | --- |
| / | Search the current folder |
| ⌘K or Ctrl+K | Find codes and links, then press Enter to copy or Shift+Enter to open |
| J or K | Preview the next or previous message without marking it read |
| Enter | Open the previewed message, or the first result when searching |
| E | Archive or restore the current email |
| ↑ or ↓ | Select a message |
| C | Copy the selected code or link |
| N | Jump to the newest arrival |
| S | Toggle star |
| Esc | Dismiss, leave full view or clear the search |
| ? | Show shortcuts |

## Local storage and privacy

The app sends requests directly to Testmail and stores the API key, preferences and mail in browser local storage. Use a trusted browser profile. Live HTML previews run in sandboxed frames. Remote images are blocked until you choose to load them. Loading images may reveal that the email was opened.

Messages, read states and stars are scoped to the active namespace. The app keeps up to 1,000 messages per namespace, subject to browser storage limits. Export important messages before clearing browser data.

**Clear local inbox** removes this namespace's cached messages, archive state, stars and read history. Messages still available on Testmail may return on refresh. **Settings → Disconnect inbox → Remove API key** removes the credential and retains cached messages for reconnection.

## Build and verify

```sh
npm run lint
npm run build
npm run preview
```

Serve the contents of `dist/` at the root of an HTTPS site. Clipboard access may require a secure context or localhost. A manual copy dialog appears if the browser blocks the clipboard.

Run `npm run standalone` to rebuild and create `dist/InboxFlow.html` with the scripts, styles, fonts and illustrations embedded. The demo works offline. A live inbox requires internet access and a Testmail account.


## Design references

The implementation adapts interaction patterns from the [shadcn mail layout](https://github.com/tajalagawani/shadcn-ui-mail-app/blob/main/src/components/mail.tsx), [Nuxt dashboard inbox](https://github.com/nuxt-ui-templates/dashboard/blob/94021e427dacfcc0e7650e0f56a93962c996dd59/app/pages/inbox.vue) and [Zero mail navigation](https://github.com/Mail-0/Zero/blob/4b642dfd9890a1fdcb1b98a177fe74ca3142c445/apps/mail/hooks/use-mail-navigation.ts).
