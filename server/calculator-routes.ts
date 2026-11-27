import { getErrorMessage } from "./utils/errors";
// Calculator Routes - Google Sheets Integration
import { Router, Request, Response } from 'express';
import { 
  createCalculatorSheet, 
  getCalculatorData, 
  updateCalculatorData, 
  listCalculatorSheets,
  CALCULATOR_TEMPLATES 
} from './google-sheets';
import { requireAuth as isAuthenticated } from './services/unified-auth';
import { requireTier, checkQuota, optionalTierInfo } from './middleware/tier-gate';

const router = Router();

// Apply tier info to all calculator routes
router.use(optionalTierInfo);

// List all available calculator types
router.get('/types', (req: Request, res: Response) => {
  const types = Object.keys(CALCULATOR_TEMPLATES).map(key => ({
    id: key,
    title: CALCULATOR_TEMPLATES[key as keyof typeof CALCULATOR_TEMPLATES].title,
  }));
  res.json(types);
});

router.post('/create', isAuthenticated, requireTier('pro'), async (req: Request, res: Response) => {
  try {
    const { type } = req.body;
    
    if (!type || !CALCULATOR_TEMPLATES[type as keyof typeof CALCULATOR_TEMPLATES]) {
      return res.status(400).json({ error: 'Invalid calculator type' });
    }

    const result = await createCalculatorSheet(type as keyof typeof CALCULATOR_TEMPLATES);
    res.json(result);
  } catch (error: unknown) {
    console.error('Error creating calculator sheet:', error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to create calculator" });
  }
});

// List all calculator sheets
router.get('/list', async (req: Request, res: Response) => {
  try {
    const sheets = await listCalculatorSheets();
    res.json(sheets);
  } catch (error: unknown) {
    console.error('Error listing calculator sheets:', error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to list calculators" });
  }
});

// Get calculator data
router.get('/data/:spreadsheetId', async (req: Request, res: Response) => {
  try {
    const { spreadsheetId } = req.params;
    const range = req.query.range as string || 'A1:F50';
    
    const data = await getCalculatorData(spreadsheetId, range);
    res.json({ data });
  } catch (error: unknown) {
    console.error('Error getting calculator data:', error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to get calculator data" });
  }
});

router.post('/data/:spreadsheetId', isAuthenticated, requireTier('pro'), async (req: Request, res: Response) => {
  try {
    const { spreadsheetId } = req.params;
    const { range, values } = req.body;
    
    if (!range || !values) {
      return res.status(400).json({ error: 'Range and values are required' });
    }

    await updateCalculatorData(spreadsheetId, range, values);
    res.json({ success: true });
  } catch (error: unknown) {
    console.error('Error updating calculator data:', error);
    console.error("[API Error]", getErrorMessage(error)); res.status(500).json({ error: "Failed to update calculator data" });
  }
});

export default router;
