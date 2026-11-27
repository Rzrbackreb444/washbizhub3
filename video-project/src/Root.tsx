import { Composition } from "remotion";
import { CleanbiVideo, FPS, DURATION_SECONDS } from "./CleanbiVideo";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CleanbiVideo"
        component={CleanbiVideo}
        durationInFrames={FPS * DURATION_SECONDS}
        fps={FPS}
        width={1080}
        height={1080}
      />
    </>
  );
};
