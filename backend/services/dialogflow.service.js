const dialogflow = require('@google-cloud/dialogflow');

const projectId = process.env.DIALOGFLOW_PROJECT_ID;

const detectIntent = async (sessionId, message) => {
  const client = new dialogflow.SessionsClient();
  const sessionPath = client.projectAgentSessionPath(projectId, sessionId);

  const request = {
    session: sessionPath,
    queryInput: {
      text: {
        text: message,
        languageCode: 'en',
      },
    },
  };

  const [response] = await client.detectIntent(request);
  const { fulfillmentText, intent, intentDetectionConfidence } = response.queryResult;
  const intentName = intent?.displayName || '';
  const isFallback = intent?.isFallback === true || intentName === 'Default Fallback Intent';
  return {
    fulfillmentText,
    isFallback,
    confidence: intentDetectionConfidence ?? 0,
    intentName,
  };
};

module.exports = { detectIntent };
