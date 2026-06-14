import styleMemoryService from '../services/styleMemoryService.js';

export const importStyleMemories = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const imported = await styleMemoryService.importMemories(user._id, req.body.posts || []);

    res.status(201).json({
      message: 'Style memories imported',
      count: imported.length,
      memories: imported,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getStyleMemories = async (req, res) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json({ message: 'Unauthorized' });

    const memories = await styleMemoryService.listMemories(user._id);
    res.json(memories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
