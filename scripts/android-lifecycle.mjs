import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const config=JSON.parse(await readFile(root+'capacitor.config.json','utf8'));
assert.match(config.appId,/^[a-zA-Z_]\w*(\.[a-zA-Z_]\w*)+$/);
const file=root+'android/app/src/main/java/'+config.appId.replaceAll('.','/')+'/MainActivity.java';
const old=await readFile(file,'utf8');
assert.match(old,/public class MainActivity extends BridgeActivity\s*\{\s*\}/,'Unexpected MainActivity template');
const java=`package ${config.appId};

import com.getcapacitor.BridgeActivity;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

/** Android lifecycle explicitly drives the game's existing local pause handler. */
public class MainActivity extends BridgeActivity {
    private boolean returningFromPause = false;

    private void enterImmersiveMode() {
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        controller.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        controller.hide(WindowInsetsCompat.Type.systemBars());
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) enterImmersiveMode();
    }

    private void sendToGame(String js) {
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().evaluateJavascript(js, null);
        }
    }

    @Override
    public void onPause() {
        returningFromPause = true;
        // Queue the pause before Capacitor pauses the WebView.
        sendToGame("if(typeof suspendMobileLifecycle==='function'){suspendMobileLifecycle();}");
        super.onPause();
    }

    @Override
    public void onResume() {
        super.onResume();
        enterImmersiveMode();
        if (returningFromPause) {
            returningFromPause = false;
            // Some WebViews do not deliver visibilitychange for HOME. If the
            // first callback was deferred, enforce the local pause here too.
            sendToGame("if(typeof suspendMobileLifecycle==='function'&&typeof state!=='undefined'){if(state==='game'&&!onlineMode){togglePause();}suspendMobileLifecycle();resumeMobileLifecycle();}");
        }
    }
}
`;
await writeFile(file,java);
console.log('Android Activity lifecycle and immersive mode installed: '+config.appId);
