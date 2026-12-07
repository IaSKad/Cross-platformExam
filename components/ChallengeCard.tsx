import { useEffect, useState } from "react";
import { Link } from "expo-router";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  View,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { getImageUrl } from "@/api/imageApi";
import type { ChallengeData } from "@/utils/challengesData";
import {
  statusLabels,
  type ChallengeStatus,
} from "@/utils/progressData";

type ChallengeCardProps = {
  challenge: ChallengeData;
  status: ChallengeStatus;
  imagePath?: string;
};

export default function ChallengeCard({
  challenge,
  status,
  imagePath,
}: ChallengeCardProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);
  const [imageError, setImageError] = useState(false);

  const likeCount = (challenge.likes ?? []).length;
  const commentCount = (challenge.comments ?? []).length;
  const inProgress = status === "in_progress";

  const showEvidence =
    status === "in_progress" || status === "completed";

  useEffect(() => {
    let active = true;

    setImageUrl(null);
    setImageError(false);
    setImageLoading(false);

    if (!showEvidence || !imagePath) {
      return;
    }

    async function loadImage(path: string) {
      setImageLoading(true);

      try {
        const url = await getImageUrl(path);

        if (active) {
          setImageUrl(url);
        }
      } catch {
        if (active) {
          setImageError(true);
        }
      } finally {
        if (active) {
          setImageLoading(false);
        }
      }
    }

    void loadImage(imagePath);

    return () => {
      active = false;
    };
  }, [challenge.id, imagePath, showEvidence]);

  return (
    <View className="px-3 pt-4">
      <Link
        href={{
          pathname: "/challengeDetails/[id]",
          params: { id: challenge.id },
        }}
        asChild
      >
        <Pressable
          className="w-full overflow-hidden rounded-2xl border border-coal/30 bg-ivory active:bg-[#EDE8DC]"
          accessibilityLabel={`${challenge.title}. Status: ${statusLabels[status]}. Se utfordring.`}
        >
          {showEvidence && imagePath ? (
            <View className="h-44 items-center justify-center bg-[#E8E3D8]">
              {imageLoading ? (
                <ActivityIndicator color="#3155D9" />
              ) : imageUrl && !imageError ? (
                <Image
                  source={{ uri: imageUrl }}
                  className="h-full w-full"
                  resizeMode="cover"
                  accessibilityLabel="Ditt lagrede bevisbilde"
                  onError={() => setImageError(true)}
                />
              ) : (
                <View className="items-center gap-2 p-4">
                  <Ionicons
                    name="image-outline"
                    size={28}
                    color="#202020"
                  />
                  <Text className="text-center text-sm text-coal">
                    Bildet kunne ikke lastes.
                  </Text>
                </View>
              )}
            </View>
          ) : null}

          <View className="min-h-[230px] gap-4 p-5">
            <View className="flex-row items-start gap-3">
              <Text className="flex-1 text-xl font-bold text-coal">
                {challenge.title}
              </Text>

              <Ionicons
                name="chevron-forward"
                size={22}
                color="#202020"
              />
            </View>

            <Text
              className="text-base leading-6 text-coal"
              numberOfLines={4}
            >
              {challenge.description}
            </Text>

            <View className="mt-auto flex-row flex-wrap items-center justify-between gap-3">
              <View
                className={
                  inProgress
                    ? "rounded-lg border border-royal bg-royal px-3 py-1"
                    : "rounded-lg border border-coal/50 bg-ivory px-3 py-1"
                }
              >
                <Text
                  className={
                    inProgress
                      ? "text-sm font-semibold text-white"
                      : "text-sm font-semibold text-coal"
                  }
                >
                  {statusLabels[status]}
                </Text>
              </View>

              <View className="flex-row items-center gap-3">
                <View className="flex-row items-center gap-1.5">
                  <Ionicons
                    name={
                      likeCount > 0 ? "heart" : "heart-outline"
                    }
                    size={20}
                    color={likeCount > 0 ? "#3155D9" : "#202020"}
                  />

                  <Text className="text-sm text-coal">
                    {likeCount}
                  </Text>
                </View>

                <View className="flex-row items-center gap-1.5">
                  <Ionicons
                    name="chatbubble-outline"
                    size={19}
                    color="#202020"
                  />

                  <Text className="text-sm text-coal">
                    {commentCount}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </Pressable>
      </Link>
    </View>
  );
}