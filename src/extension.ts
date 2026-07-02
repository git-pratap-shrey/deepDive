import * as vscode from 'vscode';

class DeepDiveSidebarProvider implements vscode.WebviewViewProvider {
	public static readonly viewType = 'deepDive.sidebarView';
	private _view?: vscode.WebviewView;

	constructor() { }

	public resolveWebviewView(
		webviewView: vscode.WebviewView,
		context: vscode.WebviewViewResolveContext,
		_token: vscode.CancellationToken,
	) {
		this._view = webviewView;
		webviewView.webview.options = { enableScripts: true };
		webviewView.webview.html = this._getHtmlForWebview();
	}

	public printMessage(text: string) {
		if (this._view) {
			this._view.show?.(true); // Focus the view
			this._view.webview.postMessage({ type: 'print', value: `hello ${text}` });
		}
	}

	private _getHtmlForWebview() {
		return `<!DOCTYPE html>
			<html lang="en">
			<head>
				<meta charset="UTF-8">
				<meta name="viewport" content="width=device-width, initial-scale=1.0">
				<title>DeepDive</title>
				<style>
					body { font-family: var(--vscode-font-family); padding: 10px; }
					#content { margin-top: 10px; }
				</style>
			</head>
			<body>
				<div><strong>DeepDive Output</strong></div>
				<div id="content">Waiting for click...</div>
				<script>
					window.addEventListener('message', event => {
						const message = event.data;
						if (message.type === 'print') {
							const contentDiv = document.getElementById('content');
							contentDiv.innerHTML = message.value + '<br/>' + contentDiv.innerHTML;
						}
					});
				</script>
			</body>
			</html>`;
	}
}

export function activate(context: vscode.ExtensionContext) {
	console.log('Congratulations, your extension "deepDive" is now active!');

	const provider = new DeepDiveSidebarProvider();

	context.subscriptions.push(
		vscode.window.registerWebviewViewProvider(DeepDiveSidebarProvider.viewType, provider)
	);

	let isListening = false;
	let selectionListener: vscode.Disposable | undefined;

	const toggleCmd = vscode.commands.registerCommand('deepDive.toggleListen', () => {
		isListening = !isListening;
		vscode.window.showInformationMessage(isListening ? 'DeepDive: Listening for clicks!' : 'DeepDive: Stopped listening.');
		
		if (isListening) {
			// Make sure the view is open when we start listening
			vscode.commands.executeCommand('deepDive.sidebarView.focus');
			
			// Attach the event listener only when active
			selectionListener = vscode.window.onDidChangeTextEditorSelection(e => {
				// Get the text at the cursor/click position
				const text = e.textEditor.document.getText(e.selections[0]);
				const wordRange = e.textEditor.document.getWordRangeAtPosition(e.selections[0].active);
				const word = wordRange ? e.textEditor.document.getText(wordRange) : '';
				
				const targetText = text || word || 'whitespace';
				provider.printMessage(targetText);
			});
			
			context.subscriptions.push(selectionListener);
		} else if (selectionListener) {
			// Clean up the event listener when disabled
			const index = context.subscriptions.indexOf(selectionListener);
			if (index > -1) {
				context.subscriptions.splice(index, 1);
			}
			selectionListener.dispose();
			selectionListener = undefined;
		}
	});

	context.subscriptions.push(toggleCmd);
}

export function deactivate() {}
