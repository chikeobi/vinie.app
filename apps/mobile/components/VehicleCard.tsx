import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Image,
    Modal,
    Dimensions,
    ImageStyle,
} from 'react-native';
import { X, Maximize2 } from 'lucide-react-native';

interface VehicleCardProps {
    image?: string;
    imageError?: boolean;
    onImageError?: () => void;
    year: string | number;
    make: string;
    model: string;
    mileage?: string;
    price?: string;
    engine?: string;
    drivetrain?: string;
    mpg?: string;
    trim?: string;
    vin?: string;
    highlights?: string[];
    specPills?: string[];
    isDark: boolean;
    theme: any;
    onPress?: () => void;
    onUnpin?: () => void;
    showUnpin?: boolean;
    showDetailsButton?: boolean;
    onDetailsPress?: () => void;
}

const asDisplayValue = (value?: string | number | null): string | null => {
    if (value === undefined || value === null) return null;
    if (typeof value === 'number') return value > 0 ? String(value) : null;

    const normalized = value.trim();
    if (!normalized || normalized === 'N/A' || normalized === 'Unavailable') {
        return null;
    }

    return normalized;
};

export function VehicleCard({
    image,
    imageError = false,
    onImageError,
    year,
    make,
    model,
    mileage,
    price,
    engine,
    drivetrain,
    mpg,
    trim,
    vin,
    isDark,
    theme,
    onPress,
    onUnpin,
    showUnpin = false,
    showDetailsButton = false,
    onDetailsPress,
}: VehicleCardProps) {
    const [expandedImage, setExpandedImage] = useState(false);
    const onTint = isDark ? '#151718' : '#FFFFFF';
    const imageSurface = isDark ? '#23262A' : '#F5F5F5';
    const displayTrim = asDisplayValue(trim);
    const displayPrice = asDisplayValue(price);
    const displayVin = asDisplayValue(vin);
    const displayMileage = asDisplayValue(mileage);
    const displaySpecs = [engine, drivetrain, mpg]
        .map((value) => asDisplayValue(value))
        .filter((value): value is string => Boolean(value));

    return (
        <>
            <TouchableOpacity
                style={[
                    styles.card,
                    {
                        backgroundColor: theme.card,
                        borderColor: theme.border,
                        shadowOpacity: isDark ? 0 : 0.09,
                        elevation: isDark ? 0 : 5,
                    },
                ]}
                onPress={onPress}
                activeOpacity={0.88}
            >
                {/* Horizontal layout: 1/3 image, 2/3 details */}
                <View style={styles.cardContent}>
                    {/* Image (1/3 width) */}
                    <TouchableOpacity
                        style={styles.imageSection}
                        onPress={() => setExpandedImage(true)}
                        activeOpacity={0.8}
                    >
                        {imageError || !image ? (
                            <View style={[styles.imagePlaceholder, { backgroundColor: imageSurface }]}>
                                <Text style={[styles.placeholderText, { color: theme.icon }]}>
                                    NO IMAGE
                                </Text>
                            </View>
                        ) : (
                            <>
                                <Image
                                    source={{ uri: image }}
                                    style={styles.cardImage}
                                    resizeMode="cover"
                                    onError={onImageError}
                                />
                                <View style={styles.expandIcon}>
                                    <Maximize2 size={14} color="#fff" strokeWidth={2} />
                                </View>
                            </>
                        )}
                    </TouchableOpacity>

                    {/* Details (2/3 width) */}
                    <View style={styles.detailsSection}>
                        {/* Title and Price */}
                        <View style={styles.titleSection}>
                            <View style={styles.titleCol}>
                                <Text style={[styles.carName, { color: theme.text }]} numberOfLines={2}>
                                    {year} {make} {model}
                                </Text>
                                {displayTrim && (
                                    <Text style={[styles.trim, { color: theme.icon }]} numberOfLines={1}>
                                        {displayTrim}
                                    </Text>
                                )}
                            </View>
                            {displayPrice && (
                                <Text style={[styles.price, { color: theme.text }]}>
                                    {displayPrice}
                                </Text>
                            )}
                        </View>

                        {/* VIN and Mileage */}
                        {(displayVin || displayMileage) && (
                            <View style={styles.metaRow}>
                                {displayVin && (
                                    <Text style={[styles.metaText, { color: theme.icon }]} numberOfLines={1}>
                                        {displayVin}
                                    </Text>
                                )}
                                {displayMileage && (
                                    <Text style={[styles.metaText, { color: theme.icon }]}>
                                        {displayMileage}
                                    </Text>
                                )}
                            </View>
                        )}

                        {/* Specs Pills */}
                        {displaySpecs.length > 0 && (
                            <View style={styles.specPills}>
                                {displaySpecs.map((spec) => (
                                    <View
                                        key={spec}
                                        style={[styles.pill, { borderColor: theme.border, backgroundColor: theme.background }]}
                                    >
                                        <Text style={[styles.pillText, { color: theme.text }]} numberOfLines={1}>
                                            {spec}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        )}
                    </View>
                </View>
            </TouchableOpacity>

            {/* Action Buttons (if applicable) */}
            {(showUnpin || showDetailsButton) && (
                <View style={styles.actions}>
                    {showUnpin && (
                        <TouchableOpacity
                            style={[styles.actionBtn, { borderColor: theme.border }]}
                            onPress={onUnpin}
                        >
                            <Text style={[styles.actionBtnText, { color: theme.icon }]}>Unpin</Text>
                        </TouchableOpacity>
                    )}
                    {showDetailsButton && (
                        <TouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: theme.tint }]}
                            onPress={onDetailsPress}
                        >
                            <Text style={[styles.actionBtnText, { color: onTint }]}>See Details</Text>
                        </TouchableOpacity>
                    )}
                </View>
            )}

            {/* Expanded Image Modal */}
            <Modal
                visible={expandedImage}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setExpandedImage(false)}
            >
                <View style={[styles.modalContainer, { backgroundColor: 'rgba(0,0,0,0.9)' }]}>
                    <TouchableOpacity
                        style={styles.closeButton}
                        onPress={() => setExpandedImage(false)}
                    >
                        <X size={28} color="#fff" strokeWidth={2} />
                    </TouchableOpacity>
                    {image && !imageError && (
                        <Image
                            source={{ uri: image }}
                            style={styles.expandedImage}
                            resizeMode="contain"
                        />
                    )}
                </View>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    card: {
        borderRadius: 16,
        borderWidth: StyleSheet.hairlineWidth,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowRadius: 12,
        marginBottom: 12,
    },
    cardContent: {
        flexDirection: 'row',
        minHeight: 140,
    },
    imageSection: {
        width: '33.33%',
        position: 'relative',
    },
    cardImage: {
        width: '100%',
        height: '100%',
    },
    imagePlaceholder: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    placeholderText: {
        fontSize: 10,
        fontWeight: '700',
        letterSpacing: 1,
    },
    expandIcon: {
        position: 'absolute',
        bottom: 6,
        right: 6,
        width: 28,
        height: 28,
        borderRadius: 6,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    detailsSection: {
        width: '66.67%',
        padding: 14,
        justifyContent: 'space-between',
    },
    titleSection: {
        marginBottom: 8,
    },
    titleCol: {
        marginBottom: 4,
    },
    carName: {
        fontSize: 16,
        fontWeight: '700',
        lineHeight: 21,
    },
    trim: {
        fontSize: 12,
        fontWeight: '500',
        marginTop: 2,
    },
    price: {
        fontSize: 16,
        fontWeight: '800',
        marginTop: 4,
    },
    metaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 8,
        marginBottom: 8,
    },
    metaText: {
        fontSize: 11,
        fontWeight: '500',
        flex: 1,
    },
    specPills: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
    },
    pill: {
        paddingVertical: 5,
        paddingHorizontal: 10,
        borderRadius: 6,
        borderWidth: 1,
    },
    pillText: {
        fontSize: 11,
        fontWeight: '600',
    },
    actions: {
        flexDirection: 'row',
        gap: 10,
        padding: 14,
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: 'rgba(0,0,0,0.05)',
    },
    actionBtn: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 10,
        alignItems: 'center',
        borderWidth: 1,
    },
    actionBtnText: {
        fontSize: 14,
        fontWeight: '600',
    },
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeButton: {
        position: 'absolute',
        top: 50,
        right: 20,
        zIndex: 10,
        width: 44,
        height: 44,
        justifyContent: 'center',
        alignItems: 'center',
    },
    expandedImage: {
        width: Dimensions.get('window').width,
        height: Dimensions.get('window').height * 0.7,
    },
});
