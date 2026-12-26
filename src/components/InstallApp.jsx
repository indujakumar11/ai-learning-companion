import { useApp } from '../hooks/useApp.js'
import { install, isApple } from '../services/app/install.js'

const OFFLINE = {
  ready: 'All lessons are saved on this device. You can read them without internet.',
  preparing: 'Saving the lessons for reading without internet. Stay online for a moment.',
  failed: 'The lessons are not saved for reading without internet yet. The app tries again the next time you open it online.',
  unsupported: 'This browser cannot save the lessons for reading without internet.',
}

export default function InstallApp() {
  const { offline, canInstall, installed } = useApp()
  return (
    <section>
      <h2>Use it like an app</h2>
      <p role="status">{OFFLINE[offline]}</p>
      {installed && <p>The app is installed.</p>}
      {!installed && canInstall && <button className="btn" onClick={install}>Install the app</button>}
      {!installed && !canInstall && (isApple() ? (
        <>
          <p>To put it on your Home Screen:</p>
          <ol className="how">
            <li>Save your progress file, using the button below. The app on your Home Screen starts empty, because it does not share progress with the browser.</li>
            <li>Open the browser’s Share menu and choose Add to Home Screen. If you see Open as Web App, leave it on.</li>
            <li>Open the app from your Home Screen, enter your name, and load the file under More.</li>
          </ol>
        </>
      ) : <p>To install it, open your browser’s menu and look for Install or Add to Home screen. Some browsers, such as Firefox on a computer, may not offer it.</p>)}
    </section>
  )
}
