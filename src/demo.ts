import type { Email } from './types'

const welcome = `Hey there 👋

Welcome to InboxFlow, your workspace for testing emails. This demo inbox includes sample messages you can explore.

Try opening a verification email to copy a code, or switch between Preview, Plain text and JSON to inspect a message.

The InboxFlow team`

export function demoEmails(now: number): Email[] {
  const address = (tag: string) => `demo.${tag}@inbox.example`
  function mail(id: string, from: string, subject: string, tag: string, minutes: number, text: string): Email {
    return {
      id, from, subject, tag, to: address(tag), timestamp: now - minutes * 60000, text,
      html: `<article style="font:16px/1.65 system-ui,sans-serif;color:#303847">
        ${text.split('\n\n').map(p => `<p>${p.replaceAll('\n','<br>')}</p>`).join('')}</article>`,
    }
  }
  const receipt = 'Demo receipt #1042\nPro plan, monthly subscription\nTotal paid: $20.00'
  return [
    mail('github', 'GitHub <noreply@github.com>', 'Your GitHub verification code', 'verification', 1,
      'Hi there,\n\nUse the code 482913 to finish signing in to your GitHub account. This code expires in 15 minutes.\n\nIf you didn’t try to sign in, you can safely ignore this email.\n\nThanks,\nThe GitHub Team'),
    mail('login', 'Linear <login@linear.app>', 'Sign in to Linear', 'login', 3,
      'Use this sign-in link to access your workspace. The link expires in 15 minutes.\n\nhttps://linear.example/sign-in/demo'),
    mail('notion', 'Notion <login@notion.so>', 'Your temporary login code', 'verification', 6,
      'Enter this login code to continue to your workspace: 926145.\n\nThis code expires in 10 minutes.'),
    {
      ...mail('stripe', 'Stripe <receipts@stripe.com>', 'Your receipt from Stripe', 'billing', 34,
        'Thanks for your payment of $20.00. Your subscription is now active.\n\nYou can find a copy of your receipt attached to this message.'),
      html: `<style>
        body{margin:0!important;background:#f4f3fa!important;font:15px/1.55 system-ui!important;color:#222039!important}
        article{max-width:570px;margin:clamp(14px,4vw,40px) auto;background:white;border-radius:18px;overflow:hidden;box-shadow:0 6px 28px #29184a0d,0 0 0 1px #1911390a}
        header{position:relative;overflow:hidden;background:linear-gradient(115deg,#4921c9,#8063ff);padding:23px 7%;font:bold 35px/1.6 Arial;color:white;letter-spacing:-2px}
        header:after,header:before{content:'';position:absolute;width:95%;height:160%;transform:rotate(-25deg);left:32%;top:-43%;border-radius:60%;background:linear-gradient(180deg,#2f17b7,#9564ff 40%,#ff9ebf 75%,#ffc77a);box-shadow:0 15px 30px #37198577}
        header:after{left:50%;top:14%;background:linear-gradient(#95f5ff,#5682ff 34%,#5222df 70%)}
        section{padding:6% 7%}div{display:flex;justify-content:space-between;align-items:center;gap:10px}
        strong{display:block;font-size:38px;letter-spacing:-2px}small{font-size:14px;color:#67627e}em{font:600 13px system-ui;color:#09795a;background:#dff8ed;padding:6px 13px;border-radius:24px}
        hr{border:none;border-top:1px dashed #d9d6e5;margin:22px 0}
        footer{background:#faf9fd;padding:17px 7%;font-size:13px;color:#605b78}
        @media(max-width:600px){article{margin:12px}body{font-size:14px!important}}
      </style>
      <article><header>stripe</header><section>
        <div><small>Receipt #1042</small><em>✓ Paid</em></div>
        <strong>$20.00</strong>
        <small>${new Date(now-34*60000).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</small>
        <hr><div><b>Pro plan</b><span>$20.00</span></div><small>Monthly subscription</small>
        <hr><div><b>Total paid</b><b>$20.00</b></div>
      </section><footer>Thank you for your payment. Your subscription is active.</footer></article>`,
      attachments: [{ filename: 'receipt-1042.txt', size: receipt.length, contentType: 'text/plain', downloadUrl: 'data:text/plain,' + encodeURIComponent(receipt) }],
    },
    mail('figma', 'Figma <notifications@figma.com>', 'You’ve been invited to a team', 'invite', 84,
      'Alex invited you to the Product Design team.\n\nOpen your team workspace in Figma to see shared files and leave feedback.\n\nhttps://figma.example/team/design'),
    mail('vercel', 'Vercel <notifications@vercel.com>', 'Production deployment successful', 'updates', 142,
      'Your production deployment for web-dashboard is ready.\n\nBranch: main · Build time: 42s'),
    {
      ...mail('welcome', 'InboxFlow <hello@inboxflow.app>', 'Welcome to InboxFlow', 'welcome', 182, welcome),
      html: `<article style="font:16px/1.65 sans-serif;max-width:680px;margin:auto">
        <img src="/flight.webp" width="100%" alt="Paper airplane flying above the clouds">
        ${welcome.split('\n\n').map(p => `<p>${p}</p>`).join('')}</article>`,
    },
    mail('linear', 'Linear <notifications@linear.app>', 'Your weekly project update', 'updates', 252,
      'The team closed 14 issues this week.\n\nThree issues are ready for your review, including the onboarding checklist and the new profile page.'),
    mail('slack', 'Slack <feedback@slack.com>', 'Join the Design team on Slack', 'invite', 1580,
      'Avery invited you to join the Design workspace on Slack.\n\nThis invitation is valid for 30 days.'),
    mail('github-2', 'GitHub <noreply@github.com>', 'A new sign-in to your account', 'updates', 3142,
      'We noticed a new sign-in to your account from Chrome on macOS.\n\nIf this was you, no action is required.'),
    mail('figma-2', 'Figma <hello@figma.com>', 'Welcome to Figma', 'welcome', 4550,
      'Your account is ready.\n\nStart a new design file or join your team to get started.'),
  ]
}


// Local deliveries let a new user try receiving and copying a code without an account.
export function demoDelivery(tag: string): Email {
  const timestamp = Date.now()
  const code = Math.floor(100000 + Math.random() * 900000)
  return {
    id: 'demo-' + timestamp, timestamp, tag, to: `demo.${tag}@inbox.example`,
    from: 'InboxFlow <demo@inbox.example>', subject: 'Your test verification code',
    text: `Your test code is ${code}. It expires in 5 minutes.\n\nThis is a simulated delivery to the ${tag} address. No email was sent.`,
  }
}
