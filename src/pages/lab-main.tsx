import { mount } from '@/boot';
import '@/styles/lab.css';
import { LabPage } from './lab/LabPage';

// Client-only (not prerendered, not in the sitemap): a developer tool.
mount(<LabPage />);
