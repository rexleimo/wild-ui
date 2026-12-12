import { syncVariables } from './variables';

figma.showUI(__html__, { width: 360, height: 440 });
figma.ui.onmessage = async message => {
  try {
    const result = await syncVariables(figma.variables, message.write ? message.json : undefined);
    figma.ui.postMessage({ json: JSON.stringify(result, null, 2) });
  } catch (error) {
    figma.ui.postMessage({ error: error.message });
  }
};
