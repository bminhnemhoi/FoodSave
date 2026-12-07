import React from "react";
import { Composition } from "remotion";
import { FoodSaveDemo } from "./FoodSaveDemo";
import timelineData from "./generated/timeline.json";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="FoodSaveDemo"
      component={FoodSaveDemo}
      durationInFrames={timelineData.totalFrames || 1800}
      fps={timelineData.fps || 30}
      width={timelineData.width || 1920}
      height={timelineData.height || 1080}
    />
  );
};
