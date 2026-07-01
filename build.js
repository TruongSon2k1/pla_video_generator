const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { execSync } = require('child_process');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const networks = [
    {
        name: 'applovin',
        script: '<script src="mraid.js"></script>',
        clickInstall: `var storeUrl = (navigator.userAgent.match(/iPhone|iPad|iPod/i) ? window.stores.ios : window.stores.gp);
\t\t\tif (typeof mraid !== "undefined") {
\t\t\t\tmraid.open();
\t\t\t} else {
\t\t\t\twindow.open(storeUrl, "_blank");
\t\t\t}`,
        bodyRequirement: '// AppLovin implementation',
        zip: false
    },
    {
        name: 'unity',
        script: '<script src="mraid.js"></script>',
        clickInstall: `var storeUrl = (navigator.userAgent.match(/iPhone|iPad|iPod/i) ? window.stores.ios : window.stores.gp);
\t\t\tif (typeof mraid !== "undefined") {
\t\t\t\tmraid.open(storeUrl);
\t\t\t} else {
\t\t\t\twindow.open(storeUrl, "_blank");
\t\t\t}`,
        bodyRequirement: '// Unity implementation',
        zip: false
    },
    {
        name: 'ironsource',
        script: '<script src="mraid.js"></script>',
        clickInstall: `var storeUrl = (navigator.userAgent.match(/iPhone|iPad|iPod/i) ? window.stores.ios : window.stores.gp);
\t\t\tif (typeof mraid !== "undefined") {
\t\t\t\tmraid.open(storeUrl);
\t\t\t} else {
\t\t\t\twindow.open(storeUrl, "_blank");
\t\t\t}`,
        bodyRequirement: '// IronSource implementation',
        zip: false
    },
    {
        name: 'google',
        script: '<script type="text/javascript" src="https://tpc.googlesyndication.com/pagead/gadgets/html5/api/exitapi.js"></script>',
        clickInstall: `var storeUrl = (navigator.userAgent.match(/iPhone|iPad|iPod/i) ? window.stores.ios : window.stores.gp);
\t\t\tif (typeof ExitApi !== "undefined") {
\t\t\t\tExitApi.exit();
\t\t\t} else {
\t\t\t\twindow.open(storeUrl, "_blank");
\t\t\t}`,
        bodyRequirement: '// Google Ads implementation',
        zip: true
    },
    {
        name: 'tiktok',
        script: '<script src="https://sf16-muse-va.ibytedtos.com/obj/union-fe-nc-i18n/playable/sdk/playable-sdk.js"></script>',
        clickInstall: `var storeUrl = (navigator.userAgent.match(/iPhone|iPad|iPod/i) ? window.stores.ios : window.stores.gp);
\t\t\tif (typeof window.openAppStore === "function") {
\t\t\t\twindow.openAppStore();
\t\t\t} else {
\t\t\t\twindow.open(storeUrl, "_blank");
\t\t\t}`,
        bodyRequirement: '// TikTok SDK implementation',
        zip: true
    },
    {
        name: 'mintegral',
        script: '',
        clickInstall: `var storeUrl = (navigator.userAgent.match(/iPhone|iPad|iPod/i) ? window.stores.ios : window.stores.gp);
\t\t\tif (typeof window.gameEnd === "function") window.gameEnd();
\t\t\tif (typeof window.install === "function") {
\t\t\t\twindow.install();
\t\t\t} else {
\t\t\t\twindow.open(storeUrl, "_blank");
\t\t\t}`,
        bodyRequirement: `function gameClose() {
\t\tconsole.log("Mintegral gameClose");
\t}
\tfunction gameStart() {
\t\tconsole.log("Mintegral gameStart");
\t}
\tif (typeof window.gameReady === "function") {
\t\twindow.gameReady();
\t}`,
        zip: true
    }
];

function question(query) {
    return new Promise((resolve) => rl.question(query, resolve));
}

function findVideoFile(inputPath) {
    if (!inputPath) return null;
    let target = inputPath.trim();
    if (fs.existsSync(target) && fs.lstatSync(target).isFile()) {
        return target;
    }
    if (!target.toLowerCase().endsWith('.mp4')) {
        const withMp4 = target + '.mp4';
        if (fs.existsSync(withMp4) && fs.lstatSync(withMp4).isFile()) {
            return withMp4;
        }
    }
    return null;
}

function createZip(htmlContent, outputZipPath) {
    const tempDir = path.join(path.dirname(outputZipPath), `temp_zip_${Date.now()}`);
    fs.mkdirSync(tempDir, { recursive: true });
    
    const indexHtmlPath = path.join(tempDir, 'index.html');
    fs.writeFileSync(indexHtmlPath, htmlContent, 'utf8');
    
    try {
        const cmd = `powershell.exe -Command "Compress-Archive -Path '${indexHtmlPath}' -DestinationPath '${outputZipPath}' -Force"`;
        execSync(cmd, { stdio: 'ignore' });
    } catch (err) {
        console.error(`Error zipping to ${outputZipPath}:`, err);
    } finally {
        if (fs.existsSync(indexHtmlPath)) {
            fs.unlinkSync(indexHtmlPath);
        }
        if (fs.existsSync(tempDir)) {
            fs.rmdirSync(tempDir);
        }
    }
}

async function main() {
    try {
        console.log('\n=========================================');
        console.log('    Video Playable Ads Multi-Builder     ');
        console.log('=========================================\n');

        const sourceHtml = path.join(__dirname, 'video.html');
        if (!fs.existsSync(sourceHtml)) {
            console.error(`Error: Source file "video.html" not found in the script directory: ${__dirname}`);
            process.exit(1);
        }

        // 1. Prompt for Output Base Name
        let baseName = await question('Enter output base file name (default: output): ');
        baseName = baseName.trim() || 'output';

        // 2. Prompt for Main Video (replacing #SOURCE_HERE)
        let mainVideoPath = null;
        while (!mainVideoPath) {
            let mainVideoInput = await question('Enter path/name of the main video (e.g. x.mp4 or x): ');
            mainVideoPath = findVideoFile(mainVideoInput);
            if (!mainVideoPath) {
                console.log(`Error: File "${mainVideoInput}" (or "${mainVideoInput}.mp4") not found. Please try again.\n`);
            }
        }

        // 3. Prompt for Ending Looper Video (replacing #VALUE_HERE)
        let endingVideoPath = null;
        let endingVideoInput = await question('Enter path/name of the ending looper video (press Enter to skip): ');
        endingVideoInput = endingVideoInput.trim();
        
        if (endingVideoInput) {
            endingVideoPath = findVideoFile(endingVideoInput);
            while (endingVideoInput && !endingVideoPath) {
                console.log(`Error: File "${endingVideoInput}" (or "${endingVideoInput}.mp4") not found.`);
                endingVideoInput = await question('Enter ending looper video path (or press Enter to skip): ');
                endingVideoInput = endingVideoInput.trim();
                if (endingVideoInput) {
                    endingVideoPath = findVideoFile(endingVideoInput);
                }
            }
        }

        // Read source HTML
        console.log('\nReading source template (video.html)...');
        let htmlContent = fs.readFileSync(sourceHtml, 'utf8');

        // Convert main video to Base64 and replace
        console.log(`Converting main video (${mainVideoPath}) to Base64...`);
        const mainVideoBuffer = fs.readFileSync(mainVideoPath);
        const mainVideoBase64 = mainVideoBuffer.toString('base64');
        console.log('Injecting main video...');
        htmlContent = htmlContent.replace(/#SOURCE_HERE/g, mainVideoBase64);

        // Convert ending video to Base64 and replace if selected
        if (endingVideoPath) {
            console.log(`Converting ending looper video (${endingVideoPath}) to Base64...`);
            const endingVideoBuffer = fs.readFileSync(endingVideoPath);
            const endingVideoBase64 = endingVideoBuffer.toString('base64');
            console.log('Injecting ending video...');
            htmlContent = htmlContent.replace(/#VALUE_HERE/g, endingVideoBase64);
        } else {
            console.log('No ending video selected. Leaving #VALUE_HERE untouched.');
        }

        // Generate files for each network
        console.log('\nGenerating network-specific playable ads...');
        for (const net of networks) {
            let netHtml = htmlContent;

            // 1. Inject script tags before </head>
            if (net.script) {
                netHtml = netHtml.replace('</head>', `${net.script}\n</head>`);
            }

            // 2. Replace clickInstall action
            if (netHtml.includes('//#NET_WORK_CODE_IMPLEMENT')) {
                netHtml = netHtml.replace('//#NET_WORK_CODE_IMPLEMENT', net.clickInstall);
            } else {
                console.warn(`Warning: Could not find "//#NET_WORK_CODE_IMPLEMENT" placeholder in video.html for ${net.name}.`);
            }

            // 3. Replace body requirement code
            if (netHtml.includes('//#PLACING_REQUIMENT_API_HERE')) {
                netHtml = netHtml.replace('//#PLACING_REQUIMENT_API_HERE', net.bodyRequirement);
            } else {
                console.warn(`Warning: Could not find "//#PLACING_REQUIMENT_API_HERE" placeholder in video.html for ${net.name}.`);
            }

            // 4. Write HTML file
            const outHtmlName = `${baseName}_${net.name}.html`;
            const outHtmlPath = path.resolve(outHtmlName);
            fs.writeFileSync(outHtmlPath, netHtml, 'utf8');
            console.log(`- Created HTML: ${outHtmlName}`);

            // 5. Write ZIP file if required
            if (net.zip) {
                const outZipName = `${baseName}_${net.name}.zip`;
                const outZipPath = path.resolve(outZipName);
                createZip(netHtml, outZipPath);
                console.log(`- Created ZIP:  ${outZipName} (contains index.html)`);
            }
        }

        console.log('\nSuccess! All playable ads generated successfully.\n');

    } catch (err) {
        console.error('An error occurred during build:', err);
    } finally {
        rl.close();
    }
}

main();
