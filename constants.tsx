
import React from 'react';
import { Briefcase, Plane, Coffee, Building2, UserCircle, MessageSquare, Upload } from 'lucide-react';
import { ConversationTopic } from './types';

export const TOPIC_ICONS = {
  [ConversationTopic.JOB_INTERVIEW]: <Briefcase size={20} />,
  [ConversationTopic.TRAVEL]: <Plane size={20} />,
  [ConversationTopic.CASUAL]: <Coffee size={20} />,
  [ConversationTopic.BUSINESS]: <Building2 size={20} />,
};

export const LEVEL_DESCRIPTION = {
  Beginner: "Focus on basics, slow speech, simple vocabulary.",
  Intermediate: "Conversational flow, phrasal verbs, mild corrections.",
  Advanced: "Complex nuances, business idioms, cultural insights."
};
